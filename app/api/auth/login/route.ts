import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  const formData = await req.formData();
  const password = String(formData.get("password") ?? "");
  const from = String(formData.get("from") ?? "/");

  const expected = process.env.SITE_ACCESS_PASSWORD;
  const token = process.env.SITE_ACCESS_TOKEN;

  const origin = req.nextUrl.origin;
  const safeFrom = from.startsWith("/") && !from.startsWith("//") ? from : "/";

  if (!expected || !token) {
    // Server misconfigured — fail closed
    const url = new URL("/pristup?error=1", origin);
    return NextResponse.redirect(url, { status: 303 });
  }

  if (password !== expected) {
    const url = new URL("/pristup?error=1", origin);
    return NextResponse.redirect(url, { status: 303 });
  }

  const url = new URL(safeFrom, origin);
  const res = NextResponse.redirect(url, { status: 303 });
  res.cookies.set("susica-access", token, {
    httpOnly: true,
    secure: req.nextUrl.protocol === "https:",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30, // 30 days
  });
  return res;
}
