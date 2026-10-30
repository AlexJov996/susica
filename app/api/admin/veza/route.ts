import { NextRequest, NextResponse } from "next/server";
import { consumeLoginToken, sessionCookie } from "@/lib/admin/auth";

/** The link of the sign-in mail: a valid token becomes a session. */
export async function GET(req: NextRequest) {
  const user = await consumeLoginToken(req.nextUrl.searchParams.get("t") ?? "");
  if (!user) return NextResponse.redirect(new URL("/admin/prijava?greska=1", req.nextUrl.origin), { status: 303 });
  const res = NextResponse.redirect(new URL("/admin", req.nextUrl.origin), { status: 303 });
  const c = await sessionCookie(user);
  res.cookies.set(c.name, c.value, c.options);
  return res;
}
