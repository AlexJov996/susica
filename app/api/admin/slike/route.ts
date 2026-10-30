import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { NextResponse, type NextRequest } from "next/server";
import { currentActor } from "@/lib/admin/auth";
import { readRows, searchRows } from "@/lib/admin/register";
import { draftImages, openDraftFor } from "@/lib/admin/store";

export type PhotoChoice = { file: string; caption: string; src: string; own?: boolean };

/** Pictures to choose from: the actor's own pictures in this page's draft first, then the register. */
export async function GET(req: NextRequest) {
  const actor = await currentActor();
  if (!actor) return NextResponse.json({ error: "Нисте пријављени." }, { status: 401 });
  const q = req.nextUrl.searchParams.get("q") ?? "";
  const path = req.nextUrl.searchParams.get("path") ?? "";
  const open = path ? await openDraftFor(path) : null;
  const own: PhotoChoice[] = open && open.authorId === actor.id ? (await draftImages(open.id)).map((i) => ({ file: i.file, caption: i.caption, src: `/api/admin/slika/${i.id}`, own: true })) : [];
  const rows = searchRows(readRows(await readFile(join(process.cwd(), "wiki/photos.md"), "utf-8")), q);
  return NextResponse.json([...own, ...rows.map((r) => ({ file: r.file, caption: r.caption, src: `/photos/${r.file}` }))]);
}
