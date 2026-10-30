import { cookies, draftMode } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { currentActor } from "@/lib/admin/auth";
import { DRAFT_COOKIE } from "@/lib/admin/overlay";
import { hrefForPath } from "@/lib/admin/pages";
import { canPreview } from "@/lib/admin/rules";
import { getDraft } from "@/lib/admin/store";

/** Open the site with one draft in place of its page (draft mode), or leave the preview (?izlaz=1). */
export async function GET(req: NextRequest) {
  const origin = req.nextUrl.origin;
  if (req.nextUrl.searchParams.has("izlaz")) {
    (await draftMode()).disable();
    (await cookies()).delete(DRAFT_COOKIE);
    return NextResponse.redirect(new URL("/admin/moje", origin), { status: 303 });
  }
  const actor = await currentActor();
  const draft = await getDraft(req.nextUrl.searchParams.get("d") ?? "");
  if (!actor || !draft || !canPreview(actor, draft)) return NextResponse.json({ error: "Овај нацрт не можете да погледате." }, { status: 403 });
  (await draftMode()).enable();
  (await cookies()).set(DRAFT_COOKIE, draft.id, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/" });
  return NextResponse.redirect(new URL(hrefForPath(draft.path, draft.content), origin), { status: 303 });
}
