import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  const url = new URL("/pristup", req.nextUrl.origin);
  const res = NextResponse.redirect(url, { status: 303 });
  res.cookies.delete("susica-access");
  return res;
}
