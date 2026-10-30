import { NextRequest } from "next/server";
import { beforeEach, expect, test, vi } from "vitest";
import { signSession, verifySession } from "@/lib/admin/session";

const SECRET = "test-secret-that-is-long-enough-0123456789";

// an in-memory stand-in for the two admin tables the sign-in touches
const db = vi.hoisted(() => ({ users: [] as Record<string, unknown>[], tokens: [] as Record<string, unknown>[] }));
vi.mock("@/lib/db", () => {
  const match = (row: Record<string, unknown>, where: Record<string, unknown>) =>
    Object.entries(where).every(([k, v]) => (v && typeof v === "object" && "gte" in v ? (row[k] as Date) >= (v as { gte: Date }).gte : row[k] === v));
  return {
    prisma: {
      adminUser: {
        findUnique: async ({ where }: { where: Record<string, unknown> }) => db.users.find((u) => match(u, where)) ?? null,
        create: async ({ data }: { data: Record<string, unknown> }) => {
          const u = { id: `u${db.users.length + 1}`, active: true, role: "EDITOR", ...data };
          db.users.push(u);
          return u;
        },
      },
      loginToken: {
        count: async ({ where }: { where: Record<string, unknown> }) => db.tokens.filter((t) => match(t, where)).length,
        create: async ({ data }: { data: Record<string, unknown> }) => {
          const t = { id: `t${db.tokens.length + 1}`, usedAt: null, createdAt: new Date(), ...data };
          db.tokens.push(t);
          return t;
        },
        findUnique: async ({ where }: { where: Record<string, unknown> }) => {
          const t = db.tokens.find((x) => match(x, where));
          return t ? { ...t, user: db.users.find((u) => u.id === t.userId) } : null;
        },
        update: async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => Object.assign(db.tokens.find((t) => t.id === where.id)!, data),
      },
    },
  };
});
const sent = vi.hoisted(() => [] as { to: string; subject: string; text: string }[]);
vi.mock("@/lib/admin/mail", () => ({ sendMail: async (m: { to: string; subject: string; text: string }) => void sent.push(m) }));

beforeEach(() => {
  db.users.length = 0;
  db.tokens.length = 0;
  sent.length = 0;
  process.env.ADMIN_SESSION_SECRET = SECRET;
  process.env.ADMIN_OWNER_EMAIL = "urednik@example.com";
  db.users.push({ id: "d", email: "djordje@example.com", name: "Ђорђе Јевтић", role: "EDITOR", active: true });
});

test("a signed session verifies; a changed byte or an expired one does not", async () => {
  const exp = Date.now() + 60_000;
  const cookie = await signSession({ userId: "d", role: "EDITOR", exp }, SECRET);
  expect(await verifySession(cookie, SECRET)).toEqual({ userId: "d", role: "EDITOR" });
  const flipped = cookie.slice(0, 5) + (cookie[5] === "A" ? "B" : "A") + cookie.slice(6);
  expect(await verifySession(flipped, SECRET)).toBeNull();
  expect(await verifySession(cookie, "another-secret-another-secret-another")).toBeNull();
  expect(await verifySession(await signSession({ userId: "d", role: "EDITOR", exp: Date.now() - 1 }, SECRET), SECRET)).toBeNull();
  expect(await verifySession("garbage", SECRET)).toBeNull();
});

test("a login token works once and not after 15 minutes", async () => {
  const { consumeLoginToken, newLoginToken } = await import("@/lib/admin/auth");
  const raw = await newLoginToken("d");
  expect(db.tokens[0].tokenHash).not.toBe(raw);
  expect((await consumeLoginToken(raw))?.id).toBe("d");
  expect(await consumeLoginToken(raw)).toBeNull();
  const late = await newLoginToken("d");
  db.tokens[1].expiresAt = new Date(Date.now() - 1);
  expect(await consumeLoginToken(late)).toBeNull();
});

test("an unknown address gets the same answer and no mail", async () => {
  const { requestLogin } = await import("@/lib/admin/auth");
  const known = await requestLogin("Djordje@Example.com ", "https://susica.rs");
  const unknown = await requestLogin("neko@example.com", "https://susica.rs");
  expect(unknown).toBe(known);
  expect(sent.map((m) => m.to)).toEqual(["djordje@example.com"]);
  expect(sent[0].text).toMatch(/https:\/\/susica\.rs\/api\/admin\/veza\?t=[A-Za-z0-9_-]{40,}/);
});

test("the owner's address makes the owner's account on first sign-in", async () => {
  const { requestLogin } = await import("@/lib/admin/auth");
  await requestLogin("urednik@example.com", "https://susica.rs");
  expect(db.users.find((u) => u.email === "urednik@example.com")?.role).toBe("OWNER");
  expect(sent).toHaveLength(1);
});

test("no more than five sign-in mails an hour go to one address", async () => {
  const { requestLogin } = await import("@/lib/admin/auth");
  for (let i = 0; i < 7; i++) await requestLogin("djordje@example.com", "https://susica.rs");
  expect(sent).toHaveLength(5);
});

test("a deactivated admin gets no link", async () => {
  const { requestLogin } = await import("@/lib/admin/auth");
  db.users[0].active = false;
  await requestLogin("djordje@example.com", "https://susica.rs");
  expect(sent).toHaveLength(0);
});

const req = (path: string, cookies: Record<string, string> = {}) => {
  const r = new NextRequest(new URL(path, "https://susica.rs"));
  for (const [k, v] of Object.entries(cookies)) r.cookies.set(k, v);
  return r;
};

test("the gate lets a signed-in admin through without the site cookie, and keeps /admin for admins", async () => {
  process.env.SITE_ACCESS_TOKEN = "site-token";
  const { middleware } = await import("@/middleware");
  const session = await signSession({ userId: "d", role: "EDITOR", exp: Date.now() + 60_000 }, SECRET);
  expect((await middleware(req("/letopis"))).headers.get("location")).toContain("/pristup");
  expect((await middleware(req("/letopis", { "susica-admin": session }))).headers.get("location")).toBeNull();
  expect((await middleware(req("/admin/strane"))).headers.get("location")).toContain("/admin/prijava");
  // the site password alone does not open the admin
  expect((await middleware(req("/admin/strane", { "susica-access": "site-token" }))).headers.get("location")).toContain("/admin/prijava");
  expect((await middleware(req("/admin/strane", { "susica-admin": session }))).headers.get("location")).toBeNull();
  expect((await middleware(req("/admin/prijava"))).headers.get("location")).toBeNull();
  expect((await middleware(req("/api/admin/veza?t=x"))).headers.get("location")).toBeNull();
  expect((await middleware(req("/api/admin/pregled?d=1"))).status).toBe(401);
});

test("a deactivated admin is signed out at the next request", async () => {
  const session = await signSession({ userId: "d", role: "EDITOR", exp: Date.now() + 60_000 }, SECRET);
  vi.doMock("next/headers", () => ({ cookies: async () => ({ get: () => ({ value: session }) }) }));
  vi.resetModules();
  const { currentActor } = await import("@/lib/admin/auth");
  expect((await currentActor())?.id).toBe("d");
  db.users[0].active = false;
  expect(await currentActor()).toBeNull();
  vi.doUnmock("next/headers");
});
