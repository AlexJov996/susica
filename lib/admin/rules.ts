/** Who may do what to a draft, and where it goes next. Pure, so the rules are tested without a database. */

export type Role = "OWNER" | "EDITOR";
export type Status = "DRAFT" | "WAITING" | "RETURNED" | "PUBLISHED" | "DISCARDED";
export type Action = "save" | "submit" | "discard" | "approve" | "return";
export type Actor = { id: string; role: Role };

/** A draft in one of these states holds its page: nobody else may start one. */
export const OPEN: Status[] = ["DRAFT", "WAITING", "RETURNED"];

const FROM: Record<Action, Status[]> = {
  save: ["DRAFT", "RETURNED"],
  submit: ["DRAFT", "RETURNED"],
  discard: OPEN,
  approve: ["WAITING"],
  return: ["WAITING"],
};

const TO: Record<Action, Status | null> = { save: null, submit: "WAITING", discard: "DISCARDED", approve: "PUBLISHED", return: "RETURNED" };

/** true, or why not (Serbian, shown to the admin). */
export function can(actor: Actor, action: Action, draft: { authorId: string; status: string }): true | string {
  const own = draft.authorId === actor.id;
  if (action === "approve" || action === "return") {
    if (actor.role !== "OWNER") return "Само уредник одобрава и враћа измене.";
  } else if (!own && !(action === "discard" && actor.role === "OWNER")) {
    return "Ово је туђи нацрт.";
  }
  if (!FROM[action].includes(draft.status as Status)) {
    if (draft.status === "WAITING") return "Нацрт чека одобрење и не може се мењати док уредник не одлучи.";
    return "Овај нацрт је већ решен.";
  }
  return true;
}

/** The state after an allowed action; saving keeps the state (a returned draft stays returned until it is sent again). */
export function next(status: Status, action: Action): Status {
  return TO[action] ?? status;
}

/** Why the page cannot be edited by this actor now, or null when it can. */
export function lockedFor(actor: Actor, open?: { authorId: string; authorName: string; status: string }): string | null {
  if (!open) return null;
  if (open.status === "WAITING") return `${open.authorName}: чека одобрење`;
  if (open.authorId === actor.id) return null;
  return `${open.authorName} ради на нацрту`;
}

/** The author and the owner may look at an open draft on the site; nobody else. */
export function canPreview(actor: Actor, draft: { authorId: string; status: string }): boolean {
  return OPEN.includes(draft.status as Status) && (draft.authorId === actor.id || actor.role === "OWNER");
}

/** Adding and removing admins is the owner's, and the owner's own account stays. */
export function canManageAdmins(actor: Actor, action: "add" | "deactivate", target?: { role: string }): true | string {
  if (actor.role !== "OWNER") return "Само уредник додаје и уклања админе.";
  if (action === "deactivate" && target?.role === "OWNER") return "Уредник се не може уклонити.";
  return true;
}
