import { NextRequest, NextResponse } from "next/server";
import { requestLogin } from "@/lib/admin/auth";

export async function POST(req: NextRequest) {
  const email = String((await req.formData()).get("email") ?? "");
  if (email.includes("@")) await requestLogin(email, req.nextUrl.origin);
  return NextResponse.redirect(new URL("/admin/prijava?poslato=1", req.nextUrl.origin), { status: 303 });
}
