import { existsSync } from "node:fs";
import { join } from "node:path";
import { photoEmbeds } from "@/lib/content/embeds";
import { hrefFor } from "@/lib/content/load";
import { resolveSpomenName } from "@/lib/content/spomen";
import type { CrkvaIntro, Licnost, SpomenGrupa, Dokument } from "@/lib/content/types";
import type { Site } from "./site";

export interface CheckResult {
  errors: string[];
  warnings: string[];
}

/** The build gate for "nothing leads nowhere" (spec §6.5). */
export function checkSite(site: Site, { photosDir, extraPhotos = new Set() }: { photosDir: string; extraPhotos?: Set<string> }): CheckResult {
  // a draft's own pictures are not on disk until approval commits them
  const exists = (file: string) => extraPhotos.has(file) || existsSync(join(photosDir, file));
  const errors: string[] = [];
  const warnings: string[] = [];
  for (const page of site.pages.values()) {
    for (const u of page.unresolved) errors.push(`${page.file}: [[${u.text}]] does not lead anywhere`);
    if (page.links.length === 0) errors.push(`${page.file}: no outgoing links in the text`);
    if (page.hero && !exists(page.hero)) errors.push(`${page.file}: hero photo ${page.hero} not found in ${photosDir}`);
    // a document's facsimiles must be there, or its page shows none
    if (page.collection === "dokumenti") for (const file of [(page as unknown as Dokument).image, ...((page as unknown as Dokument).images ?? [])]) if (file && !exists(file)) errors.push(`${page.file}: facsimile ${file} not found in ${photosDir}`);
    for (const file of photoEmbeds(page.bodyMd)) if (!exists(file)) errors.push(`${page.file}: embedded photo ${file} not found in ${photosDir}`);
    // people named by hand must exist; a memorial name that leads nowhere is allowed but reported (spec §6.5)
    const refs = page.collection === "ljudi" ? [(page as unknown as Licnost).person] : page.collection === "spomen" ? (page as unknown as SpomenGrupa).names.map((n) => n.ref) : [];
    for (const ref of refs) if (ref && !site.registry.byKey(`person:${ref}`)) errors.push(`${page.file}: ${ref} is not a person in the trees`);
    if (page.collection === "spomen") {
      for (const n of (page as unknown as SpomenGrupa).names) if (!n.ref && resolveSpomenName(n, site.registry).via === "none") warnings.push(`${page.file}: ${n.name} без везе (no tree person, no single house)`);
    }
    for (const a of page.ambiguous) warnings.push(`${page.file}: "${a.text}" is ambiguous (${a.candidates.join(", ")}); use [[kuca/slug]]`);
  }
  // a page's „Где“ may only name places that have a page (once the land is live)
  const placesLive = site.registry.entities.some((e) => e.kind === "place");
  if (placesLive) {
    for (const page of site.pages.values()) {
      for (const slug of (page as { places?: string[] }).places ?? []) {
        if (!site.registry.byKey(`atar:${slug}`)) errors.push(`${page.file}: place "${slug}" has no page in wiki/atar`);
      }
    }
  }

  // a point's „Документ“ may only name documents that have a page (once documents are live)
  if (site.registry.entities.some((e) => e.kind === "dokument")) {
    for (const page of site.pages.values()) {
      for (const slug of (page as { documents?: string[] }).documents ?? []) {
        if (!site.registry.byKey(`dokumenti:${slug}`)) errors.push(`${page.file}: document "${slug}" has no page in wiki/dokumenti`);
      }
    }
  }

  // one name, one place: a variant shared by two places would send readers to the wrong one
  const byAlias = new Map<string, { name: string; keys: Set<string> }>();
  for (const e of site.registry.entities) {
    if (e.kind !== "place") continue;
    for (const a of e.aliases) {
      const k = a.toLocaleLowerCase("sr");
      const hit = byAlias.get(k) ?? { name: a, keys: new Set<string>() };
      byAlias.set(k, (hit.keys.add(e.key), hit));
    }
  }
  for (const { name, keys } of byAlias.values()) if (keys.size > 1) errors.push(`"${name}" names two places (${[...keys].join(", ")}); keep the variant on one of them`);
  return { errors, warnings };
}

/** Literal internal hrefs in source code (template literals are built from data and checked through pages). */
export function sourceHrefs(src: string): string[] {
  return [...src.matchAll(/href(?:=|:\s*)"(\/[^"]*)"/g)].map((m) => m[1]);
}

/** Links written by hand in components must point at an existing page or an enabled route; static files are fine. */
export function checkHrefs(hrefs: { file: string; href: string }[], site: Site, routes: string[]): string[] {
  // wiki pages, plus houses and people once their routes are live
  // an anchor-only page (/spomen#g, /brojevi#t) counts as its route, never as /spomen/g
  const pages = new Set([...[...site.pages.values()].map((p) => hrefFor(p.collection, p.slug)), ...site.registry.entities.filter((e) => e.linkable !== false).map((e) => e.href)].map((h) => h.split("#")[0]));
  const errors: string[] = [];
  for (const { file, href } of hrefs) {
    const path = href.split(/[?#]/)[0];
    // files, live routes, pages; /api/ handlers (the draft preview's way out) are routes, not pages
    if (/\.[a-z0-9]+$/i.test(path) || path.startsWith("/api/") || routes.includes(path) || pages.has(path)) continue;
    errors.push(`${file}: link ${path} does not lead to a page`);
  }
  return errors;
}

/** The church intro links people by hand (`ref`) and shows photos: each must exist, or the page loses them silently. */
export function checkCrkvaIntro(intro: CrkvaIntro, site: Site, { photosDir, extraPhotos = new Set() }: { photosDir: string; extraPhotos?: Set<string> }): string[] {
  const errors: string[] = [];
  for (const p of intro.people) if (p.ref && !site.registry.byKey(`person:${p.ref}`)) errors.push(`wiki/crkva/_crkva.md: ${p.name} links to ${p.ref}, which is not a person in the trees`);
  for (const file of [intro.hero, ...intro.tokens.map((t) => t.photo)]) if (file && !extraPhotos.has(file) && !existsSync(join(photosDir, file))) errors.push(`wiki/crkva/_crkva.md: photo ${file} not found in ${photosDir}`);
  return errors;
}

/** A file rendered with `renderInSite` (the glossary, the books page): every wikilink must lead somewhere. */
export function checkStandalone(name: string, r: { unresolved: { text: string }[] }): string[] {
  return r.unresolved.map((u) => `${name}: [[${u.text}]] does not lead anywhere`);
}
