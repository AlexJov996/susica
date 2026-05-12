import { NextRequest, NextResponse } from "next/server";

const COOKIE_NAME = "susica-access";

export const config = {
  // Run on everything except: static assets, auth API, the password page itself
  matcher: ["/((?!_next/static|_next/image|favicon.ico|robots.txt|generated|api/auth|pristup).*)"],
};

export function middleware(req: NextRequest) {
  const cookie = req.cookies.get(COOKIE_NAME)?.value;
  const expected = process.env.SITE_ACCESS_TOKEN ?? "";

  if (cookie && expected && cookie === expected) {
    return NextResponse.next();
  }

  const url = req.nextUrl.clone();
  url.pathname = "/pristup";
  url.searchParams.set("from", req.nextUrl.pathname);
  return NextResponse.redirect(url);
}
