import { expect, test } from "vitest";
import { can, lockedFor, next, OPEN, type Actor } from "@/lib/admin/rules";

const owner: Actor = { id: "o", role: "OWNER" };
const djordje: Actor = { id: "d", role: "EDITOR" };
const nebojsa: Actor = { id: "n", role: "EDITOR" };
const draft = (status: string, authorId = "d") => ({ authorId, status }) as const;

test("an editor can save, submit and discard only their own draft", () => {
  expect(can(djordje, "save", draft("DRAFT"))).toBe(true);
  expect(can(djordje, "submit", draft("DRAFT"))).toBe(true);
  expect(can(djordje, "discard", draft("DRAFT"))).toBe(true);
  for (const action of ["save", "submit", "discard"] as const) expect(can(nebojsa, action, draft("DRAFT"))).toMatch(/туђ/);
});

test("only the owner approves or returns, and only a waiting draft", () => {
  expect(can(djordje, "approve", draft("WAITING"))).toMatch(/уредник/);
  expect(can(djordje, "return", draft("WAITING"))).toMatch(/уредник/);
  expect(can(owner, "approve", draft("WAITING"))).toBe(true);
  expect(can(owner, "return", draft("WAITING"))).toBe(true);
  expect(can(owner, "approve", draft("DRAFT"))).not.toBe(true);
  expect(next("WAITING", "approve")).toBe("PUBLISHED");
  expect(next("WAITING", "return")).toBe("RETURNED");
});

test("a waiting draft cannot be edited until it is decided", () => {
  expect(can(djordje, "save", draft("WAITING"))).not.toBe(true);
  expect(can(djordje, "submit", draft("WAITING"))).not.toBe(true);
});

test("a returned draft can be edited and submitted again", () => {
  expect(can(djordje, "save", draft("RETURNED"))).toBe(true);
  expect(next("RETURNED", "save")).toBe("RETURNED");
  expect(can(djordje, "submit", draft("RETURNED"))).toBe(true);
  expect(next("RETURNED", "submit")).toBe("WAITING");
});

test("a page with another author's open draft is locked for everyone else", () => {
  const open = { authorId: "d", authorName: "Ђорђе Јевтић", status: "DRAFT" };
  expect(lockedFor(nebojsa, open)).toBe("Ђорђе Јевтић ради на нацрту");
  expect(lockedFor(owner, open)).toBe("Ђорђе Јевтић ради на нацрту");
  expect(lockedFor(djordje, open)).toBeNull();
  expect(lockedFor(nebojsa, { ...open, status: "WAITING" })).toBe("Ђорђе Јевтић: чека одобрење");
  expect(lockedFor(djordje, { ...open, status: "WAITING" })).toBe("Ђорђе Јевтић: чека одобрење");
});

test("a published or discarded draft frees the page", () => {
  expect(OPEN).not.toContain("PUBLISHED");
  expect(OPEN).not.toContain("DISCARDED");
  expect(lockedFor(nebojsa, undefined)).toBeNull();
});

test("the owner may discard anyone's open draft, so a departed admin's draft does not lock a page for ever", () => {
  expect(can(owner, "discard", draft("DRAFT"))).toBe(true);
  expect(can(owner, "discard", draft("WAITING"))).toBe(true);
  expect(can(owner, "discard", draft("PUBLISHED"))).not.toBe(true);
});

test("only the owner adds or deactivates admins", async () => {
  const { canManageAdmins } = await import("@/lib/admin/rules");
  expect(canManageAdmins(owner, "add")).toBe(true);
  expect(canManageAdmins(djordje, "add")).toMatch(/уредник/);
  expect(canManageAdmins(djordje, "deactivate", { role: "EDITOR" })).toMatch(/уредник/);
  expect(canManageAdmins(owner, "deactivate", { role: "EDITOR" })).toBe(true);
});

test("the owner cannot be deactivated", async () => {
  const { canManageAdmins } = await import("@/lib/admin/rules");
  expect(canManageAdmins(owner, "deactivate", { role: "OWNER" })).toMatch(/не може/);
});
