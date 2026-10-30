import { prisma } from "@/lib/db";
import { can, canManageAdmins, lockedFor, next, OPEN, type Action, type Actor, type Role, type Status } from "./rules";

export class Refused extends Error {}

const withAuthor = { author: { select: { id: true, name: true, email: true } } } as const;

/** The draft that holds a page now (at most one by the rules), with its author's name. */
export async function openDraftFor(path: string) {
  return prisma.draft.findFirst({ where: { path, status: { in: OPEN } }, include: withAuthor, orderBy: { createdAt: "desc" } });
}

/** Every open draft, by path: one query for the list of pages. */
export async function openDrafts() {
  const rows = await prisma.draft.findMany({ where: { status: { in: OPEN } }, include: withAuthor });
  return new Map(rows.map((d) => [d.path, d]));
}

/** The latest published draft of each path, for „Објављује се“ until the deploy carries it. */
export async function lastPublished() {
  const rows = await prisma.draft.findMany({ where: { status: "PUBLISHED" }, orderBy: { decidedAt: "desc" }, select: { path: true, content: true, decidedAt: true } });
  const out = new Map<string, { content: string; decidedAt: Date | null }>();
  for (const r of rows) if (!out.has(r.path)) out.set(r.path, { content: r.content, decidedAt: r.decidedAt });
  return out;
}

export async function getDraft(id: string) {
  return prisma.draft.findUnique({ where: { id }, include: { ...withAuthor, reviewer: { select: { name: true } } } });
}

/**
 * Create the actor's draft of a page, or update the one they hold (with a new base when the change was carried
 * onto a newer version of the page). Another author's open draft refuses it.
 */
export async function saveDraft(actor: Actor, path: string, baseSha: string, content: string, base: string) {
  return prisma.$transaction(async (tx) => {
    const open = await tx.draft.findFirst({ where: { path, status: { in: OPEN } }, include: withAuthor });
    if (open) {
      const locked = lockedFor(actor, { authorId: open.authorId, authorName: open.author.name, status: open.status });
      if (locked) throw new Refused(locked);
      const ok = can(actor, "save", open);
      if (ok !== true) throw new Refused(ok);
      return tx.draft.update({ where: { id: open.id }, data: { content, baseSha, base } });
    }
    return tx.draft.create({ data: { path, baseSha, base, content, authorId: actor.id } });
  }, { isolationLevel: "Serializable" });
}

/** Move a draft by an action the rules allow; approval's commit sha and a return's comment ride along. */
export async function setStatus(id: string, actor: Actor, action: Exclude<Action, "save">, extra: { comment?: string; commitSha?: string; content?: string } = {}) {
  const draft = await prisma.draft.findUnique({ where: { id } });
  if (!draft) throw new Refused("Нацрт не постоји.");
  const ok = can(actor, action, draft);
  if (ok !== true) throw new Refused(ok);
  const now = new Date();
  const decided = action === "approve" || action === "return";
  // only from the state it was read in: two decisions at once cannot both win
  const { count } = await prisma.draft.updateMany({
    where: { id, status: draft.status },
    data: {
      status: next(draft.status as Status, action),
      ...(action === "submit" ? { submittedAt: now } : {}),
      ...(decided ? { decidedAt: now, reviewerId: actor.id } : {}),
      ...(extra.comment !== undefined ? { comment: extra.comment } : {}),
      ...(extra.commitSha ? { commitSha: extra.commitSha } : {}),
      ...(extra.content !== undefined ? { content: extra.content } : {}),
    },
  });
  if (!count) throw new Refused("Нацрт је у међувремену промењен; освежите страну.");
  // a thrown-away draft takes its uploaded pictures with it
  if (action === "discard") await prisma.draftImage.deleteMany({ where: { draftId: id } });
  return (await prisma.draft.findUnique({ where: { id } }))!;
}

export async function listDrafts(filter: { authorId?: string; status?: Status[] } = {}) {
  return prisma.draft.findMany({
    where: { ...(filter.authorId ? { authorId: filter.authorId } : {}), ...(filter.status ? { status: { in: filter.status } } : {}) },
    include: withAuthor,
    orderBy: { updatedAt: "desc" },
  });
}

export async function users() {
  // the owner first ("OWNER" sorts after "EDITOR")
  return prisma.adminUser.findMany({ orderBy: [{ role: "desc" }, { name: "asc" }] });
}

export async function userByEmail(email: string) {
  return prisma.adminUser.findUnique({ where: { email: email.trim().toLowerCase() } });
}

export async function userById(id: string) {
  return prisma.adminUser.findUnique({ where: { id } });
}

export async function addUser(actor: Actor, name: string, email: string, role: Role = "EDITOR") {
  const ok = canManageAdmins(actor, "add");
  if (ok !== true) throw new Refused(ok);
  return prisma.adminUser.upsert({ where: { email: email.trim().toLowerCase() }, update: { name, active: true }, create: { name, email: email.trim().toLowerCase(), role } });
}

export async function deactivateUser(actor: Actor, id: string) {
  const user = await prisma.adminUser.findUnique({ where: { id } });
  if (!user) throw new Refused("Тај админ не постоји.");
  const ok = canManageAdmins(actor, "deactivate", user);
  if (ok !== true) throw new Refused(ok);
  return prisma.adminUser.update({ where: { id }, data: { active: false } });
}

/** A draft picture with what decides who may see it. */
export async function getDraftImage(id: string) {
  return prisma.draftImage.findUnique({ where: { id }, include: { draft: { select: { authorId: true, status: true } } } });
}

/** The pictures of a draft, without their bytes. */
export async function draftImages(draftId: string) {
  return prisma.draftImage.findMany({ where: { draftId }, select: { id: true, file: true, width: true, height: true, caption: true, source: true, author: true }, orderBy: { createdAt: "asc" } });
}

/** The pictures of a draft with their bytes, for the commit. */
export async function draftImageBytes(draftId: string) {
  return prisma.draftImage.findMany({ where: { draftId }, orderBy: { createdAt: "asc" } });
}

export async function addDraftImage(draftId: string, img: { file: string; data: Buffer; width: number; height: number; caption: string; source: string; author: string }) {
  // the same picture uploaded twice into one draft is one picture; another draft keeps its own row
  return prisma.draftImage.upsert({ where: { draftId_file: { draftId, file: img.file } }, update: { caption: img.caption, source: img.source, author: img.author }, create: { draftId, ...img, data: Uint8Array.from(img.data) } });
}

export async function deleteDraftImages(draftId: string) {
  await prisma.draftImage.deleteMany({ where: { draftId } });
}
