import { join } from "node:path";
import { listWikiDir, perOverlay, readWikiFile } from "@/lib/content/wikiFs";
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

/** The houses read from wiki/families (sorted by file name, one parser), through the draft overlay when there is one. */
export async function familiesFromWiki(root = join(process.cwd(), "wiki")): Promise<FamilyRow[]> {
  const dir = join(root, "families");
  const clanIndex = parseClanIndex(await readWikiFile(join(dir, "_index.md")));
  const files = (await listWikiDir(dir)).filter((f) => f.endsWith(".md") && f !== "_index.md").sort();
  const texts = await Promise.all(files.map((f) => readWikiFile(join(dir, f))));
  return files.flatMap((file, i) => {
    const row = familyRow(file, texts[i], (clan) => clan ?? resolveClan(file, clanIndex));
    return row ? [row] : [];
  });
}

/** One family file as a house row (null when its tree is empty); ids are `<house slug>#<bullet index>`. */
export function familyRow(file: string, text: string, clanOf: (clan: string | null) => string = (c) => c ?? ""): FamilyRow | null {
  const p = parseFamilyMarkdown(file, text);
  if (!p.people.length) return null;
  const id = (t: number) => `${p.slug}#${t}`;
  return {
    id: p.slug, slug: p.slug, surname: p.surname, branch: p.branch ?? null, clan: clanOf(p.clan),
    founderName: p.founderName ?? null, description: p.description ?? null, treeNumber: p.treeNumber ?? null, pdfPages: p.pdfPages ?? null,
    people: p.people
      .map((x) => ({
        id: id(x.tempId), name: x.name, nickname: x.nickname ?? null, spouseName: x.spouseName ?? null, spouseBirth: x.spouseBirth ?? null,
        spouseDeath: x.spouseDeath ?? null, birthYear: x.birthYear ?? null, deathYear: x.deathYear ?? null,
        parentId: x.parentTempId !== null ? id(x.parentTempId) : null, generation: x.generation, siblingOrder: x.siblingOrder,
        isCasualty: x.isCasualty, casualtyNote: x.casualtyNote ?? null, notes: x.notes ?? null,
      }))
      .sort(byTree),
  };
}

/** Every house with its people: the wiki is the source (the Family/Person tables are no longer read). */
export const loadFamilyRows = perOverlay(() => familiesFromWiki());
