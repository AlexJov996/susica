import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { prisma } from "@/lib/db";
import { sendMail } from "./mail";
import type { Actor } from "./rules";
import { SESSION_COOKIE, SESSION_DAYS, signSession, verifySession } from "./session";

const TOKEN_MINUTES = 15;
const MAILS_PER_HOUR = 5;
export const LOGIN_ANSWER = "Ако је адреса у списку админа, послали смо вам везу за пријаву. Веза важи 15 минута.";

const hash = (raw: string) => createHash("sha256").update(raw).digest("hex");
const normal = (email: string) => email.trim().toLowerCase();

/** A one-time sign-in token; only its hash is stored. */
export async function newLoginToken(userId: string): Promise<string> {
  const raw = randomBytes(32).toString("base64url");
  await prisma.loginToken.create({ data: { userId, tokenHash: hash(raw), expiresAt: new Date(Date.now() + TOKEN_MINUTES * 60_000) } });
  return raw;
}

/** The user a token signs in, once, within its 15 minutes, while the user is active; else null. */
export async function consumeLoginToken(raw: string) {
  const t = await prisma.loginToken.findUnique({ where: { tokenHash: hash(raw) }, include: { user: true } });
  if (!t || t.usedAt || t.expiresAt < new Date() || !t.user?.active) return null;
  await prisma.loginToken.update({ where: { id: t.id }, data: { usedAt: new Date() } });
  return t.user;
}

/**
 * Mail a sign-in link to an admin. The answer is the same for every address, so the form does not tell who is
 * an admin. The owner's address (ADMIN_OWNER_EMAIL) makes the owner's account the first time.
 */
export async function requestLogin(email: string, origin: string): Promise<string> {
  const address = normal(email);
  let user = await prisma.adminUser.findUnique({ where: { email: address } });
  const owner = process.env.ADMIN_OWNER_EMAIL && normal(process.env.ADMIN_OWNER_EMAIL);
  if (!user && owner && address === owner) user = await prisma.adminUser.create({ data: { email: address, name: "Уредник", role: "OWNER" } });
  if (!user || !user.active) return LOGIN_ANSWER;
  const recent = await prisma.loginToken.count({ where: { userId: user.id, createdAt: { gte: new Date(Date.now() - 3_600_000) } } });
  if (recent >= MAILS_PER_HOUR) return LOGIN_ANSWER;
  const raw = await newLoginToken(user.id);
  await sendMail({
    to: address,
    subject: "Пријава у админ Сушице",
    text: `Добар дан, ${user.name}.\n\nЗа пријаву отворите ову везу (важи ${TOKEN_MINUTES} минута и само једном):\n${origin}/api/admin/veza?t=${raw}\n\nАко нисте тражили пријаву, занемарите ову поруку.`,
  });
  return LOGIN_ANSWER;
}

/** The cookie value for a signed-in user. */
export async function sessionCookie(user: { id: string; role: string }) {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret) throw new Error("ADMIN_SESSION_SECRET is not set");
  const value = await signSession({ userId: user.id, role: user.role as Actor["role"], exp: Date.now() + SESSION_DAYS * 86_400_000 }, secret);
  return { name: SESSION_COOKIE, value, options: { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax" as const, path: "/", maxAge: SESSION_DAYS * 86_400 } };
}

export type CurrentActor = Actor & { name: string; email: string };

/** The signed-in admin of this request, read fresh from the database (a deactivated admin is nobody). */
export async function currentActor(): Promise<CurrentActor | null> {
  const s = await verifySession((await cookies()).get(SESSION_COOKIE)?.value, process.env.ADMIN_SESSION_SECRET);
  if (!s) return null;
  const user = await prisma.adminUser.findUnique({ where: { id: s.userId } });
  if (!user || !user.active) return null;
  return { id: user.id, role: user.role as Actor["role"], name: user.name, email: user.email };
}
