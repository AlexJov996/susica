import { NextRequest, NextResponse } from "next/server";
import { currentActor } from "@/lib/admin/auth";
import { linkChoices, resolveChoice, type Of } from "@/lib/admin/links";
import { getSite } from "@/lib/links/site";

/** What the editor's „Веза“ can point at: pages, houses and people whose name contains the query. */
export async function GET(req: NextRequest) {
  if (!(await currentActor())) return NextResponse.json({ error: "Нисте пријављени." }, { status: 401 });
  const p = req.nextUrl.searchParams;
  const of = (["place", "document", "person", "page"] as const).find((x) => x === p.get("of")) as Of | undefined;
  const site = await getSite();
  if (of && p.has("resolve")) return NextResponse.json({ label: resolveChoice(site, of, p.get("resolve") ?? "") });
  return NextResponse.json(linkChoices(site, p.get("q") ?? "", of));
}
