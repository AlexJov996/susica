"use server";

import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { currentActor } from "@/lib/admin/auth";
import type { DocNode } from "@/lib/admin/doc";
import { contentFor } from "@/lib/admin/edit";
import { blobSha, EDITABLE, splitFile, type Fields } from "@/lib/admin/file";
import { github } from "@/lib/admin/github";
import { sendMail } from "@/lib/admin/mail";
import { publish, returnDraft, validateDraft, type PublishDeps } from "@/lib/admin/publish";
import { getDraft, openDraftFor, Refused, saveDraft, setStatus, users } from "@/lib/admin/store";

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
export async function saveDraftAction(path: string, edit: { fields: Fields; doc: string }): Promise<Result> {
  return guarded(async () => {
    const actor = await currentActor();
    if (!actor) return { ok: false, message: "Пријава је истекла. Пријавите се поново." };
    if (!EDITABLE(path)) return { ok: false, message: "Ова страна се не може мењати." };
    const disk = await published(path);
    const open = await openDraftFor(path);
    const own = open && open.authorId === actor.id ? open : null;
    const content = contentFor(own?.content ?? disk, disk, edit.fields, JSON.parse(edit.doc) as DocNode);
    if (content === null && !own) return { ok: true, message: "Нема измена у односу на објављену страну." };
    const draft = await saveDraft(actor, path, own?.baseSha ?? blobSha(disk), content ?? disk);
    revalidatePath("/admin", "layout");
    return { ok: true, id: draft.id, message: content === null ? "Нацрт је сада исти као објављена страна." : "Нацрт је сачуван. Сајт још није промењен." };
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
    github: { getFile: (p) => github().getFile(p), putFile: (...a) => github().putFile(...a) },
    sendMail,
    validate: validateDraft,
    today: () => new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Belgrade" }),
    origin,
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
