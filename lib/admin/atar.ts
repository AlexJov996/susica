import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { parse } from "yaml";
import type { MestoKind } from "@/lib/content/types";
import type { Point } from "./coords";

export type AdminPlace = { path: string; slug: string; title: string; kind: MestoKind; coords: Point; approx: boolean };

/** Every place of the land as published (the disk, never a draft): its file, name, kind and position on the sketch. */
export async function adminPlaces(root = process.cwd()): Promise<AdminPlace[]> {
  const dir = join(root, "wiki", "atar");
  const names = (await readdir(dir)).filter((n) => n.endsWith(".md") && !n.startsWith("_")).sort();
  const out: AdminPlace[] = [];
  for (const n of names) {
    const front = /^---\n([\s\S]*?)\n---/.exec(await readFile(join(dir, n), "utf-8"))?.[1] ?? "";
    const d = (parse(front) ?? {}) as Record<string, unknown>;
    if (!Array.isArray(d.coords)) continue;
    out.push({ path: `wiki/atar/${n}`, slug: String(d.slug), title: String(d.title), kind: d.kind as MestoKind, coords: d.coords as Point, approx: d.approx === true });
  }
  return out;
}
