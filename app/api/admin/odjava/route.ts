import { draftMode } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE } from "@/lib/admin/session";

export async function POST(req: NextRequest) {
  (await draftMode()).disable();
  const res = NextResponse.redirect(new URL("/admin/prijava", req.nextUrl.origin), { status: 303 });
  res.cookies.delete(SESSION_COOKIE);
  res.cookies.delete("susica-nacrt");
  return res;
}
