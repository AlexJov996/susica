import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE, verifySession } from "@/lib/admin/session";

const COOKIE_NAME = "susica-access";

// the admin's own way in: the sign-in page and the two links of the sign-in mail
const ADMIN_OPEN = ["/admin/prijava", "/api/admin/prijava", "/api/admin/veza"];

export const config = {
  // Run on everything except: static assets, auth API, the password page itself
  matcher: ["/((?!_next/static|_next/image|favicon.ico|robots.txt|api/auth|pristup).*)"],
};

export async function middleware(req: NextRequest) {
  const path = req.nextUrl.pathname;
  const admin = path === "/admin" || path.startsWith("/admin/") || path.startsWith("/api/admin/");
  if (admin && ADMIN_OPEN.includes(path)) return NextResponse.next();
  const signedIn = !!(await verifySession(req.cookies.get(SESSION_COOKIE)?.value, process.env.ADMIN_SESSION_SECRET));

  // The admin is for admins only; the site password does not open it.
  if (admin) {
    if (signedIn) return NextResponse.next();
    if (path.startsWith("/api/")) return NextResponse.json({ error: "Нисте пријављени." }, { status: 401 });
    const url = req.nextUrl.clone();
    url.pathname = "/admin/prijava";
    url.search = "";
    return NextResponse.redirect(url);
  }

  // Local checks (taste inspector, curl) cannot send the cookie; never honoured in production.
  if (process.env.NODE_ENV !== "production" && process.env.SITE_ACCESS_DISABLED === "1") {
    return NextResponse.next();
  }

  // A signed-in admin sees the site (and the previews of drafts) without the site password.
  if (signedIn) return NextResponse.next();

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
