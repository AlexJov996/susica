import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { cache } from "react";
import { prisma } from "@/lib/db";
import { parseClanIndex, resolveClan } from "@/lib/parser/parseClanIndex";
import { parseFamilyMarkdown } from "@/lib/parser/parseFamily";

/** One house with every person, in the shape both loaders read (Prisma rows, or the same rows built from the wiki). */
export interface FamilyRow {
  id: string;
  slug: string;
  surname: string;
  branch: string | null;
  clan: string;
  founderName: string | null;
  description: string | null;
  treeNumber: number | null;
  pdfPages: string | null;
  people: {
    id: string; name: string; nickname: string | null; spouseName: string | null; spouseBirth: number | null; spouseDeath: number | null;
    birthYear: number | null; deathYear: number | null; parentId: string | null; generation: number; siblingOrder: number;
    isCasualty: boolean; casualtyNote: string | null; notes: string | null;
  }[];
}

const byTree = (a: FamilyRow["people"][number], b: FamilyRow["people"][number]) =>
  a.generation - b.generation || a.siblingOrder - b.siblingOrder || a.name.localeCompare(b.name, "sr");

/**
 * The houses as `prisma/seed.ts` would write them, read straight from wiki/families (same files, same order, same
 * parser). Used when SITE_DATA=wiki: local checks while the shared database is unavailable.
 */
export function familiesFromWiki(root = join(process.cwd(), "wiki")): FamilyRow[] {
  const dir = join(root, "families");
  const clanIndex = parseClanIndex(readFileSync(join(dir, "_index.md"), "utf-8"));
  const files = readdirSync(dir).filter((f) => f.endsWith(".md") && f !== "_index.md").sort();
  return files.flatMap((file) => {
    const p = parseFamilyMarkdown(file, readFileSync(join(dir, file), "utf-8"));
    if (!p.people.length) return [];
    const id = (t: number) => `${p.slug}#${t}`;
    return [{
      id: p.slug, slug: p.slug, surname: p.surname, branch: p.branch ?? null, clan: p.clan ?? resolveClan(file, clanIndex),
      founderName: p.founderName ?? null, description: p.description ?? null, treeNumber: p.treeNumber ?? null, pdfPages: p.pdfPages ?? null,
      people: p.people
        .map((x) => ({
          id: id(x.tempId), name: x.name, nickname: x.nickname ?? null, spouseName: x.spouseName ?? null, spouseBirth: x.spouseBirth ?? null,
          spouseDeath: x.spouseDeath ?? null, birthYear: x.birthYear ?? null, deathYear: x.deathYear ?? null,
          parentId: x.parentTempId !== null ? id(x.parentTempId) : null, generation: x.generation, siblingOrder: x.siblingOrder,
          isCasualty: x.isCasualty, casualtyNote: x.casualtyNote ?? null, notes: x.notes ?? null,
        }))
        .sort(byTree),
    }];
  });
}

/** Every house with its people: from the database, or from the wiki when SITE_DATA=wiki. */
export const loadFamilyRows = cache(async (): Promise<FamilyRow[]> => {
  if (process.env.SITE_DATA === "wiki") return familiesFromWiki();
  return prisma.family.findMany({
    orderBy: { orderIndex: "asc" },
    select: {
      id: true, slug: true, surname: true, branch: true, clan: true, founderName: true, description: true, treeNumber: true, pdfPages: true,
      people: {
        orderBy: [{ generation: "asc" }, { siblingOrder: "asc" }, { name: "asc" }],
        select: {
          id: true, name: true, nickname: true, spouseName: true, spouseBirth: true, spouseDeath: true, birthYear: true, deathYear: true, parentId: true,
          generation: true, siblingOrder: true, isCasualty: true, casualtyNote: true, notes: true,
        },
      },
    },
  });
});
