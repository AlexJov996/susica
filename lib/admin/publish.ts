import { join } from "node:path";
import { loadAtarIntro } from "@/lib/content/load";
import { withOverlay } from "@/lib/content/wikiFs";
import { checkAll } from "@/lib/links/checkAll";
import { buildSite } from "@/lib/links/site";
import { joinFile, splitFile } from "./file";
import { ConflictError, type GitHub } from "./github";
import type { Mail } from "./mail";
import { can, type Action, type Actor } from "./rules";
import { unsafeMarkup } from "./safety";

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
      return errors;
    } catch (e) {
      return [(e as Error).message];
    }
  }).then((errors) => errors.map((e) => e.replaceAll(`${process.cwd()}/`, "")));
}

/** Approve a waiting draft: check it, commit it to main on GitHub (the deploy follows), tell the author. */
export async function publish(id: string, owner: Person, deps: PublishDeps): Promise<PublishResult> {
  const draft = await deps.getDraft(id);
  if (!draft) return { ok: false, message: "Нацрт не постоји." };
  const allowed = can(owner, "approve", draft);
  if (allowed !== true) return { ok: false, message: allowed };
  const errors = [...unsafeMarkup(splitFile(draft.content).body), ...(await deps.validate(draft))];
  if (errors.length) return { ok: false, message: "Измена би покварила сајт, па није објављена.", errors };
  const remote = await deps.github.getFile(draft.path);
  const stale = "Страна је у међувремену промењена. Вратите измену аутору: када је поново сачува, пренеће се на нову верзију.";
  if (remote.sha !== draft.baseSha) return { ok: false, message: stale };
  const text = joinFile(draft.content, splitFile(draft.content), deps.today());
  const title = titleOf(draft);
  let commitSha: string;
  try {
    ({ commitSha } = await deps.github.commit([{ path: draft.path, content: text, baseSha: draft.baseSha }], { message: `Садржај: ${title} — ${draft.author.name}, одобрио ${owner.name}`, author: { name: draft.author.name, email: draft.author.email } }));
  } catch (e) {
    if (e instanceof ConflictError) return { ok: false, message: stale };
    throw e;
  }
  // the commit is made: from here on the owner hears that it is published, and what else went wrong
  const short = commitSha.slice(0, 7);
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
