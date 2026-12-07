import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { loadCrkvaIntro, loadOKnjigama, loadRecnik } from "@/lib/content/load";
import { ENABLED_ROUTES, isEnabled } from "@/lib/content/routes";
import { loadHouses } from "@/lib/data/houses";
import { parseRecords, renderRecord } from "@/lib/tree/records";
import { checkCrkvaIntro, checkHrefs, checkSite, checkStandalone, sourceHrefs } from "./check";
import { renderInSite, type Site } from "./site";

const SOURCE_DIRS = ["app/(novi)", "components/home", "components/layout", "components/page", "components/scenes", "components/tree", "components/atar", "components/crkva", "components/spomen", "components/brojevi"];

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : p.endsWith(".tsx") ? [p] : [];
  });
}

/**
 * Everything `pnpm check:links` checks, as data: dead wikilinks, missing photos, hand-written hrefs that lead nowhere,
 * the church intro, the glossary and the books page. `wikiRoot` is the wiki directory; the repo is its parent.
 */
export async function checkAll(site: Site, wikiRoot: string = join(process.cwd(), "wiki"), { sources = true, extraPhotos = new Set<string>() }: { sources?: boolean; extraPhotos?: Set<string> } = {}): Promise<{ errors: string[]; warnings: string[] }> {
  const repo = dirname(wikiRoot);
  const photosDir = join(repo, "public/photos");
  const { errors, warnings } = checkSite(site, { photosDir, extraPhotos });
  // hand-written hrefs live in the code, which a draft never changes (and a deployed function does not carry)
  const code = process.cwd();
  const hrefs = !sources ? [] : SOURCE_DIRS.flatMap((d) => walk(join(code, d))).flatMap((f) => sourceHrefs(readFileSync(f, "utf-8")).map((href) => ({ file: relative(code, f), href })));
  // nav and footer list every planned route but render only enabled ones
  const planned = hrefs.filter((h) => !/components\/layout\/(Nav|Footer)\.tsx$/.test(h.file));
  errors.push(...checkHrefs(planned, site, ENABLED_ROUTES));
  if (isEnabled("/crkva") && existsSync(join(wikiRoot, "crkva/_crkva.md"))) errors.push(...checkCrkvaIntro(await loadCrkvaIntro(wikiRoot), site, { photosDir, extraPhotos }));
  // the glossary and the books page live outside the collections; their wikilinks are checked the same way
  if (existsSync(join(wikiRoot, "recnik.md"))) {
    const recnik = await loadRecnik(wikiRoot);
    errors.push(...checkStandalone("wiki/recnik.md", renderInSite(recnik.bodyMd, site)));
    for (const w of recnik.words) if (w.vidi) errors.push(...checkStandalone(`wiki/recnik.md (${w.word})`, renderInSite(`[[${w.vidi}]]`, site)));
  }
  if (existsSync(join(wikiRoot, "o-knjigama.md"))) errors.push(...checkStandalone("wiki/o-knjigama.md", renderInSite((await loadOKnjigama(wikiRoot)).bodyMd, site)));
  errors.push(...checkRecords(await loadHouses(), site));
  return { errors, warnings };
}

/** Милић 2024 records in the family files: every link leads somewhere, and a linked head is a person of that house. */
export function checkRecords(houses: { slug: string; records: string | null }[], site: Site): string[] {
  return houses.flatMap((h) =>
    parseRecords(h.records).flatMap((b) => {
      if (b.kind !== "r") return [];
      const out = renderRecord(b, site.registry).unresolved.map((t) => `family ${h.slug}: record links to "${t}", which does not exist`);
      if (b.person && !b.person.startsWith(`${h.slug}/`)) out.push(`family ${h.slug}: record head links to ${b.person}, a person of another house`);
      return out;
    }),
  );
}
