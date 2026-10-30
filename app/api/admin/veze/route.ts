import { NextRequest, NextResponse } from "next/server";
import { currentActor } from "@/lib/admin/auth";
import { linkChoices } from "@/lib/admin/links";
import { getSite } from "@/lib/links/site";

/** What the editor's „Веза“ can point at: pages, houses and people whose name contains the query. */
export async function GET(req: NextRequest) {
  if (!(await currentActor())) return NextResponse.json({ error: "Нисте пријављени." }, { status: 401 });
  return NextResponse.json(linkChoices(await getSite(), req.nextUrl.searchParams.get("q") ?? ""));
}
