import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { loadCrkvaIntro, loadOKnjigama, loadRecnik } from "../lib/content/load";
import { ENABLED_ROUTES, isEnabled } from "../lib/content/routes";
import { checkCrkvaIntro, checkHrefs, checkSite, checkStandalone, sourceHrefs } from "../lib/links/check";
import { getSite, renderInSite } from "../lib/links/site";

const ROOT = process.cwd();
const SOURCE_DIRS = ["app/(novi)", "components/home", "components/layout", "components/page", "components/scenes", "components/tree", "components/atar", "components/crkva", "components/spomen", "components/brojevi"];

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : p.endsWith(".tsx") ? [p] : [];
  });
}

(async () => {
  const site = await getSite();
  const { errors, warnings } = checkSite(site, { photosDir: join(ROOT, "public/photos") });
  const hrefs = SOURCE_DIRS.flatMap((d) => walk(join(ROOT, d))).flatMap((f) => sourceHrefs(readFileSync(f, "utf-8")).map((href) => ({ file: relative(ROOT, f), href })));
  // nav and footer list every planned route but render only enabled ones
  const planned = hrefs.filter((h) => !/components\/layout\/(Nav|Footer)\.tsx$/.test(h.file));
  errors.push(...checkHrefs(planned, site, ENABLED_ROUTES));
  if (isEnabled("/crkva")) errors.push(...checkCrkvaIntro(await loadCrkvaIntro(), site, { photosDir: join(ROOT, "public/photos") }));
  // the glossary and the books page live outside the collections; their wikilinks are checked the same way
  if (existsSync(join(ROOT, "wiki/recnik.md"))) {
    const recnik = await loadRecnik();
    errors.push(...checkStandalone("wiki/recnik.md", renderInSite(recnik.bodyMd, site)));
    for (const w of recnik.words) if (w.vidi) errors.push(...checkStandalone(`wiki/recnik.md (${w.word})`, renderInSite(`[[${w.vidi}]]`, site)));
  }
  if (existsSync(join(ROOT, "wiki/o-knjigama.md"))) errors.push(...checkStandalone("wiki/o-knjigama.md", renderInSite((await loadOKnjigama()).bodyMd, site)));
  for (const w of warnings) console.warn(`warning  ${w}`);
  for (const e of errors) console.error(`error    ${e}`);
  console.log(`check-links: ${site.pages.size} pages, ${hrefs.length} hand-written links, ${errors.length} errors, ${warnings.length} warnings`);
  process.exit(errors.length ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
