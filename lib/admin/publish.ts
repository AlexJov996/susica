import { join } from "node:path";
import { loadAtarIntro } from "@/lib/content/load";
import { withOverlay } from "@/lib/content/wikiFs";
import { checkAll } from "@/lib/links/checkAll";
import { buildSite } from "@/lib/links/site";
import { photoEmbeds } from "@/lib/content/embeds";
import { joinFile, splitFile } from "./file";
import { appendRows } from "./register";
import { photoValues, specsFor } from "./schema";
import { parse } from "yaml";
import { ConflictError, type CommitFile, type GitHub } from "./github";

const REGISTER = "wiki/photos.md";
import type { Mail } from "./mail";
import { can, type Action, type Actor } from "./rules";
import { unsafeMarkup } from "./safety";
import { checkFamily } from "@/lib/parser/checkFamily";
import { TREES } from "@/scripts/trees-table";

type Person = Actor & { name: string; email: string };
type DraftRow = { id: string; path: string; baseSha: string; content: string; authorId: string; status: string; author: { name: string; email: string } };

export interface PublishDeps {
  getDraft(id: string): Promise<DraftRow | null>;
  setStatus(id: string, actor: Actor, action: Exclude<Action, "save">, extra?: { comment?: string; commitSha?: string; content?: string }): Promise<unknown>;
  github: GitHub;
  sendMail(m: Mail): Promise<void>;
  validate(draft: { path: string; content: string; images?: string[] }): Promise<string[]>;
  today(): string;
  origin: string;
  /** The draft's uploaded pictures with their bytes, and dropping them once committed (phase 6b). */
  images?(draftId: string): Promise<{ file: string; data: Buffer | Uint8Array; caption: string; source: string; author: string }[]>;
  dropImages?(draftId: string): Promise<void>;
}

export type PublishResult = { ok: boolean; message: string; errors?: string[] };

const titleOf = (d: { path: string; content: string }) => splitFile(d.content).fields.title ?? d.path;

/**
 * Everything the build would refuse, with the draft in place of its file: frontmatter rules, dead wikilinks,
 * missing photos, the intros' references. An empty list means the site builds with this draft.
 */
export async function validateDraft(draft: { path: string; content: string; images?: string[] }): Promise<string[]> {
  const extraPhotos = new Set(draft.images ?? []);
  return withOverlay(new Map([[draft.path, draft.content]]), async () => {
    try {
      const site = await buildSite();
      await loadAtarIntro();
      const { errors } = await checkAll(site, join(process.cwd(), "wiki"), { sources: false, extraPhotos });
      return [...errors, ...familyErrors(draft.path, draft.content)];
    } catch (e) {
      return [(e as Error).message];
    }
  }).then((errors) => errors.map((e) => e.replaceAll(`${process.cwd()}/`, "")));
}

/** A house's count gate (pnpm check:families) on the draft: the tree must still hold together. */
function familyErrors(path: string, content: string): string[] {
  const file = /^wiki\/families\/([^/]+)\.md$/.exec(path)?.[1];
  const row = file && TREES.find((t) => t.file === file);
  if (!row) return [];
  return checkFamily(`${file}.md`, content, row).errors.map((e) => `${file}: ${e}`);
}

/** Approve a waiting draft: check it, commit it to main on GitHub (the deploy follows), tell the author. */
export async function publish(id: string, owner: Person, deps: PublishDeps): Promise<PublishResult> {
  const draft = await deps.getDraft(id);
  if (!draft) return { ok: false, message: "Нацрт не постоји." };
  const allowed = can(owner, "approve", draft);
  if (allowed !== true) return { ok: false, message: allowed };
  // only pictures the page still shows (main picture or in the text): one uploaded and then removed is not published
  const front = (parse(/^---\n([\s\S]*?)\n---/.exec(draft.content)?.[1] ?? "") ?? {}) as Record<string, unknown>;
  const used = new Set([splitFile(draft.content).fields.hero, ...photoEmbeds(splitFile(draft.content).body), ...photoValues(specsFor(draft.path, front), front)].filter(Boolean));
  const pictures = ((await deps.images?.(id)) ?? []).filter((p) => used.has(p.file) || draft.path === REGISTER);
  const errors = [...unsafeMarkup(splitFile(draft.content).body), ...(await deps.validate({ ...draft, images: pictures.map((p) => p.file) }))];
  if (errors.length) return { ok: false, message: "Измена би покварила сајт, па није објављена.", errors };
  const remote = await deps.github.getFile(draft.path);
  const stale = "Страна је у међувремену промењена. Вратите измену аутору: када је поново сачува, пренеће се на нову верзију.";
  if (remote.sha !== draft.baseSha) return { ok: false, message: stale };
  const text = joinFile(draft.content, splitFile(draft.content), deps.today());
  const title = titleOf(draft);
  let commitSha: string;
  try {
    const files: CommitFile[] = [{ path: draft.path, content: text, baseSha: draft.baseSha }];
    if (pictures.length) {
      // new pictures go in as new files, and their rows join the register as main has it now (guarded, so a
      // register changed in between stops the commit instead of being overwritten)
      const reg = await deps.github.getFile(REGISTER);
      for (const p of pictures) files.push({ path: `public/photos/${p.file}`, content: Buffer.from(p.data), baseSha: null, same: true });
      files.push({ path: REGISTER, content: appendRows(reg.text, pictures.map((p) => ({ file: p.file, caption: p.caption, source: p.source, author: p.author, skip: false }))), baseSha: reg.sha });
    }
    ({ commitSha } = await deps.github.commit(files, { message: `Садржај: ${title} — ${draft.author.name}, одобрио ${owner.name}`, author: { name: draft.author.name, email: draft.author.email } }));
  } catch (e) {
    if (e instanceof ConflictError) return { ok: false, message: stale };
    throw e;
  }
  // the commit is made: from here on the owner hears that it is published, and what else went wrong
  const short = commitSha.slice(0, 7);
  // the pictures now live in git; their bytes leave the database
  await deps.dropImages?.(id).catch(() => undefined);
  try {
    await deps.setStatus(id, owner, "approve", { commitSha, content: text });
  } catch (e) {
    return { ok: true, message: `Измена је објављена (commit ${short}), али захтев није обележен као објављен: ${(e as Error).message}` };
  }
  try {
    await deps.sendMail({ to: draft.author.email, subject: `Објављено: ${title}`, text: `Уредник је одобрио вашу измену стране „${title}“.\n\nНа сајту ће бити за 2–3 минута.` });
  } catch {
    return { ok: true, message: `Одобрено и објављено (commit ${short}), али мејл аутору није послат.` };
  }
  return { ok: true, message: "Одобрено. Сајт ће бити објављен за 2–3 минута." };
}

/** Send a waiting draft back to its author with the owner's comment (required). */
export async function returnDraft(id: string, owner: Person, comment: string, deps: PublishDeps): Promise<PublishResult> {
  const note = comment.trim();
  if (!note) return { ok: false, message: "Упишите аутору шта треба да промени." };
  const draft = await deps.getDraft(id);
  if (!draft) return { ok: false, message: "Нацрт не постоји." };
  const allowed = can(owner, "return", draft);
  if (allowed !== true) return { ok: false, message: allowed };
  await deps.setStatus(id, owner, "return", { comment: note });
  const title = titleOf(draft);
  await deps.sendMail({
    to: draft.author.email,
    subject: `Враћено: ${title}`,
    text: `Уредник је вратио вашу измену стране „${title}“:\n\n${note}\n\nНацрт је сачуван. Поправите га и пошаљите поново:\n${deps.origin}/admin/strane/${draft.path.replace(/^wiki\//, "")}`,
  });
  return { ok: true, message: "Враћено аутору са коментаром." };
}
