/**
 * The admin session cookie: a JSON payload and its HMAC-SHA256, both base64url. Web Crypto only, so the
 * middleware (edge) and the server read it the same way.
 */

export const SESSION_COOKIE = "susica-admin";
export const SESSION_DAYS = 30;

export type SessionPayload = { userId: string; role: "OWNER" | "EDITOR"; exp: number };

const enc = new TextEncoder();

function b64url(bytes: Uint8Array): string {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromB64url(s: string): Uint8Array<ArrayBuffer> {
  const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/"));
  const out = new Uint8Array(new ArrayBuffer(bin.length));
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function key(secret: string) {
  return crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

export async function signSession(payload: SessionPayload, secret: string): Promise<string> {
  const body = b64url(enc.encode(JSON.stringify(payload)));
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", await key(secret), enc.encode(body)));
  return `${body}.${b64url(sig)}`;
}

/** The session's user and role, or null for a forged, malformed or expired cookie (or no secret). */
export async function verifySession(cookie: string | undefined, secret: string | undefined): Promise<{ userId: string; role: SessionPayload["role"] } | null> {
  if (!cookie || !secret) return null;
  const [body, sig] = cookie.split(".");
  if (!body || !sig) return null;
  try {
    const ok = await crypto.subtle.verify("HMAC", await key(secret), fromB64url(sig), enc.encode(body));
    if (!ok) return null;
    const p = JSON.parse(new TextDecoder().decode(fromB64url(body))) as SessionPayload;
    if (typeof p.exp !== "number" || p.exp < Date.now() || !p.userId) return null;
    return { userId: p.userId, role: p.role };
  } catch {
    return null;
  }
}
