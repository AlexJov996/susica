"use server";

import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { currentActor } from "@/lib/admin/auth";
import type { DocNode } from "@/lib/admin/doc";
import { contentFor } from "@/lib/admin/edit";
import { blobSha, EDITABLE, pageEditable, splitFile, type Fields } from "@/lib/admin/file";
import { processUpload } from "@/lib/admin/images";
import { rebase } from "@/lib/admin/rebase";
import { specsFor, type Spec } from "@/lib/admin/schema";
import { valuesFromClient } from "@/lib/admin/values";
import { parse } from "yaml";
import { setRows } from "@/lib/admin/register";
import { unsafeMarkup } from "@/lib/admin/safety";
import { rebaseHouse, trustedPeople, writeHouse, type Block, type TreePerson } from "@/lib/admin/tree";
import { github } from "@/lib/admin/github";
import { sendMail } from "@/lib/admin/mail";
import { publish, returnDraft, validateDraft, type PublishDeps } from "@/lib/admin/publish";
import { addDraftImage, addUser, deactivateUser, deleteDraftImages, draftImageBytes, getDraft, openDraftFor, Refused, saveDraft, setStatus, users } from "@/lib/admin/store";

export type Result = { ok: boolean; message: string; id?: string };

const published = (path: string) => readFile(join(process.cwd(), path), "utf-8");

async function origin() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  return host ? `${h.get("x-forwarded-proto") ?? "https"}://${host}` : (process.env.SITE_URL ?? "https://susica.rs");
}

async function guarded(fn: () => Promise<Result>): Promise<Result> {
  try {
    return await fn();
  } catch (e) {
    if (e instanceof Refused) return { ok: false, message: e.message };
    console.error(e);
    return { ok: false, message: "Нешто није успело. Покушајте поново, а ако се понови, јавите уреднику." };
  }
}

/** Save the form as the actor's draft of a page. Nothing on the site changes. */
// the editor's document arrives as JSON text: Tiptap's objects are not plain enough for a server action argument
export async function saveDraftAction(path: string, edit: { fields: Fields; doc: string; values?: string }, { keep = false }: { keep?: boolean } = {}): Promise<Result> {
  if (!pageEditable(path)) return { ok: false, message: "Ова страна се не може мењати овде." };
  return saveEdited(path, { keep }, (base, disk) => {
    // the type's data (6c): only keys this file's schema allows, coerced on the server
    let data: { values: Record<string, unknown>; specs: Spec[] } | undefined;
    if (edit.values) {
      const front = (parse(/^---\n([\s\S]*?)\n---/.exec(base)?.[1] ?? "") ?? {}) as Record<string, unknown>;
      data = { values: valuesFromClient(path, front, edit.values), specs: specsFor(path, front) };
    }
    return contentFor(base, disk, edit.fields, JSON.parse(edit.doc) as DocNode, data) ?? disk;
  });
}

/** Save a house's description and tree (6d) as the actor's draft of its family file. */
export async function saveTreeAction(path: string, edit: { description: string; people: string }): Promise<Result> {
  if (!/^wiki\/families\//.test(path)) return { ok: false, message: "Ово није стабло." };
  // each kept line comes from the file on the server, never from the browser
  return saveEdited(path, { rebaseWith: rebaseHouse }, (base) =>
    writeHouse(base, { description: JSON.parse(edit.description) as Block[], people: trustedPeople(base, JSON.parse(edit.people) as TreePerson[]) }),
  );
}

/**
 * The draft flow every editor shares: the actor's own draft or the published file is the base, `make` gives the new
 * text (an Error's message goes back to the admin), and a page changed since the draft began gets the edit carried over.
 */
async function saveEdited(
  path: string,
  { keep = false, rebaseWith = rebase }: { keep?: boolean; rebaseWith?: (base: string, draft: string, disk: string) => string | null },
  make: (base: string, disk: string) => string): Promise<Result> {
  return guarded(async () => {
    const actor = await currentActor();
    if (!actor) return { ok: false, message: "Пријава је истекла. Пријавите се поново." };
    if (!EDITABLE(path)) return { ok: false, message: "Ова страна се не може мењати." };
    const disk = await published(path);
    const open = await openDraftFor(path);
    const own = open && open.authorId === actor.id ? open : null;
    const base = own?.content ?? disk;
    let edited: string;
    try {
      edited = make(base, disk);
    } catch (e) {
      // a required list emptied (e.g. every name of a memorial group removed), a tree that cannot be written
      return { ok: false, message: (e as Error).message };
    }
    const unsafe = unsafeMarkup(splitFile(edited).body);
    if (unsafe.length) return { ok: false, message: unsafe.join(" ") };
    // `keep`: a picture is about to be uploaded into this draft, so it must exist even with the text unchanged
    if (edited === disk && !own && !keep) return { ok: true, message: "Нема измена у односу на објављену страну." };
    // the page changed since the draft began: carry the author's change onto the new version
    const stale = own && own.baseSha !== blobSha(disk);
    const content = stale ? (own.base ? rebaseWith(own.base, edited, disk) : null) : edited;
    if (content === null) return { ok: false, message: "Објављена страна се у међувремену променила баш на месту које сте мењали. Одбаците нацрт и унесите измену поново на новој верзији." };
    const draft = await saveDraft(actor, path, stale ? blobSha(disk) : (own?.baseSha ?? blobSha(disk)), content, stale ? disk : (own?.base ?? disk));
    revalidatePath("/admin", "layout");
    if (stale) return { ok: true, id: draft.id, message: "Страна се у међувремену променила; ваша измена је пренета на нову верзију и сачувана. Погледајте је пре слања." };
    return { ok: true, id: draft.id, message: content === disk ? "Нацрт је сада исти као објављена страна." : "Нацрт је сачуван. Сајт још није промењен." };
  });
}

/** Send a saved draft to the owner for approval: the page locks and the owner gets a mail. */
export async function submitDraftAction(id: string): Promise<Result> {
  return guarded(async () => {
    const actor = await currentActor();
    if (!actor) return { ok: false, message: "Пријава је истекла. Пријавите се поново." };
    await setStatus(id, actor, "submit");
    const draft = (await getDraft(id))!;
    const title = splitFile(draft.content).fields.title ?? draft.path;
    const link = `${await origin()}/admin/zahtevi/${id}`;
    for (const owner of (await users()).filter((u) => u.role === "OWNER" && u.active)) {
      await sendMail({ to: owner.email, subject: `Нови захтев: ${title} (${actor.name})`, text: `${actor.name} је послао измену стране „${title}“ на одобрење.\n\nПогледајте је овде:\n${link}` });
    }
    revalidatePath("/admin", "layout");
    return { ok: true, id, message: "Послато на одобрење. Јавићемо вам мејлом када уредник одлучи." };
  });
}

/** Throw a draft away: the author's own, or (the owner) anyone's. */
export async function discardDraftAction(id: string): Promise<Result> {
  return guarded(async () => {
    const actor = await currentActor();
    if (!actor) return { ok: false, message: "Пријава је истекла. Пријавите се поново." };
    await setStatus(id, actor, "discard");
    revalidatePath("/admin", "layout");
    return { ok: true, message: "Нацрт је одбачен." };
  });
}

function publishDeps(origin: string): PublishDeps {
  return {
    getDraft,
    setStatus,
    // resolved on use, so a return (which commits nothing) works without GitHub configured
    github: { getFile: (p) => github().getFile(p), commit: (...a) => github().commit(...a) },
    sendMail,
    validate: validateDraft,
    today: () => new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Belgrade" }),
    origin,
    images: (draftId) => draftImageBytes(draftId),
    dropImages: (draftId) => deleteDraftImages(draftId),
  };
}

/** The owner approves a waiting draft: it is checked, committed to GitHub and the author is told. */
export async function approveAction(id: string): Promise<Result & { errors?: string[] }> {
  try {
    const actor = await currentActor();
    if (!actor) return { ok: false, message: "Пријава је истекла. Пријавите се поново." };
    const r = await publish(id, actor, publishDeps(await origin()));
    revalidatePath("/admin", "layout");
    return r;
  } catch (e) {
    console.error(e);
    return { ok: false, message: "Објављивање није успело (GitHub или мејл). Ништа није промењено на сајту; покушајте поново." };
  }
}

/** The owner returns a waiting draft to its author with a comment. */
export async function returnAction(id: string, comment: string): Promise<Result> {
  return guarded(async () => {
    const actor = await currentActor();
    if (!actor) return { ok: false, message: "Пријава је истекла. Пријавите се поново." };
    const r = await returnDraft(id, actor, comment, publishDeps(await origin()));
    revalidatePath("/admin", "layout");
    return r;
  });
}

/** The owner adds an admin (or brings a removed one back) and mails them where to sign in. */
export async function addAdminAction(name: string, email: string): Promise<Result> {
  return guarded(async () => {
    const actor = await currentActor();
    if (!actor) return { ok: false, message: "Пријава је истекла. Пријавите се поново." };
    if (!name.trim() || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) return { ok: false, message: "Упишите име и исправну адресу е-поште." };
    const user = await addUser(actor, name.trim(), email);
    await sendMail({
      to: user.email,
      subject: "Админ сајта Сушица",
      text: `Добар дан, ${user.name}.\n\n${actor.name} вас је додао као админа сајта Сушица. Можете да мењате текстове страна; измене објављује уредник.\n\nЗа пријаву упишите своју адресу овде, па ћете добити везу:\n${await origin()}/admin/prijava`,
    });
    revalidatePath("/admin/admini");
    return { ok: true, message: `${user.name} је додат и добио је мејл са упутством.` };
  });
}

/** The owner removes an admin: their session ends at the next request; their open drafts stay for the owner to settle. */
export async function deactivateAdminAction(id: string): Promise<Result> {
  return guarded(async () => {
    const actor = await currentActor();
    if (!actor) return { ok: false, message: "Пријава је истекла. Пријавите се поново." };
    const user = await deactivateUser(actor, id);
    revalidatePath("/admin/admini");
    return { ok: true, message: `${user.name} више није админ.` };
  });
}

/**
 * A picture uploaded into the actor's draft of a page. The page must have a saved draft of theirs first (the
 * form saves one before uploading). The picture stays private to the author and the owner until approval.
 */
export async function uploadImageAction(path: string, form: FormData): Promise<Result & { file?: string; caption?: string; src?: string }> {
  return guarded(async () => {
    const actor = await currentActor();
    if (!actor) return { ok: false, message: "Пријава је истекла. Пријавите се поново." };
    const open = await openDraftFor(path);
    if (!open || open.authorId !== actor.id || !["DRAFT", "RETURNED"].includes(open.status)) return { ok: false, message: "Прво сачувајте нацрт ове стране, па додајте слику." };
    const upload = form.get("slika");
    const caption = String(form.get("caption") ?? "").trim();
    const source = String(form.get("source") ?? "").trim();
    const author = String(form.get("author") ?? "").trim();
    if (!(upload instanceof File) || !upload.size) return { ok: false, message: "Изаберите слику." };
    if (!caption || !source) return { ok: false, message: "Упишите натпис и извор слике." };
    const r = await processUpload(Buffer.from(await upload.arrayBuffer()), upload.name, { caption });
    if ("error" in r) return { ok: false, message: r.error };
    // the very same picture is already on the site: use it, with the register's caption
    if (existsSync(join(process.cwd(), "public/photos", r.file))) return { ok: true, file: r.file, caption, src: `/photos/${r.file}`, message: "Ова слика је већ на сајту; користи се постојећа." };
    const img = await addDraftImage(open.id, { ...r, caption, source, author });
    revalidatePath("/admin", "layout");
    return { ok: true, id: img.id, file: img.file, caption, message: "Слика је додата у нацрт." };
  });
}

/**
 * Save corrections of the photo register (caption, source, author, hidden) as the actor's draft of wiki/photos.md.
 * Only the edited rows' lines change; a draft based on an older register is carried onto the new one.
 */
export async function saveRegisterAction(edits: [string, { caption?: string; source?: string; author?: string; skip?: boolean }][]): Promise<Result> {
  return guarded(async () => {
    const actor = await currentActor();
    if (!actor) return { ok: false, message: "Пријава је истекла. Пријавите се поново." };
    const path = "wiki/photos.md";
    const disk = await published(path);
    const open = await openDraftFor(path);
    const own = open && open.authorId === actor.id ? open : null;
    const clean = new Map(edits.map(([file, e]) => [file, { ...e, ...(e.caption !== undefined ? { caption: e.caption.trim() } : {}) }]));
    const edited = setRows(own?.content ?? disk, clean);
    const unsafe = unsafeMarkup(edited);
    if (unsafe.length) return { ok: false, message: unsafe.join(" ") };
    if (edited === disk && !own) return { ok: true, message: "Нема измена у односу на објављени регистар." };
    const stale = own && own.baseSha !== blobSha(disk);
    const content = stale ? (own.base ? rebase(own.base, edited, disk) : null) : edited;
    if (content === null) return { ok: false, message: "Регистар се у међувремену променио баш у редовима које сте мењали. Одбаците нацрт и унесите измене поново." };
    const draft = await saveDraft(actor, path, stale ? blobSha(disk) : (own?.baseSha ?? blobSha(disk)), content, stale ? disk : (own?.base ?? disk));
    revalidatePath("/admin", "layout");
    return { ok: true, id: draft.id, message: "Измене регистра су сачуване као нацрт. Сајт још није промењен." };
  });
}
