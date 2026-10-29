import { existsSync } from "node:fs";
import { join } from "node:path";
import { photoEmbeds } from "@/lib/content/embeds";
import type { Site } from "./site";

export interface CheckResult {
  errors: string[];
  warnings: string[];
}

/** The build gate for "nothing leads nowhere" (spec §6.5). */
export function checkSite(site: Site, { photosDir }: { photosDir: string }): CheckResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  for (const page of site.pages.values()) {
    for (const u of page.unresolved) errors.push(`${page.file}: [[${u.text}]] does not lead anywhere`);
    if (page.links.length === 0) errors.push(`${page.file}: no outgoing links in the text`);
    if (page.hero && !existsSync(join(photosDir, page.hero))) errors.push(`${page.file}: hero photo ${page.hero} not found in ${photosDir}`);
    for (const file of photoEmbeds(page.bodyMd)) if (!existsSync(join(photosDir, file))) errors.push(`${page.file}: embedded photo ${file} not found in ${photosDir}`);
    for (const a of page.ambiguous) warnings.push(`${page.file}: "${a.text}" is ambiguous (${a.candidates.join(", ")}); use [[kuca/slug]]`);
  }
  return { errors, warnings };
}

/** Literal internal hrefs in source code (template literals are built from data and checked through pages). */
export function sourceHrefs(src: string): string[] {
  return [...src.matchAll(/href(?:=|:\s*)"(\/[^"]*)"/g)].map((m) => m[1]);
}

/** Links written by hand in components must point at an existing page or an enabled route; static files are fine. */
export function checkHrefs(hrefs: { file: string; href: string }[], site: Site, routes: string[]): string[] {
  // wiki pages, plus houses and people once their routes are live
  const pages = new Set([...[...site.pages.values()].map((p) => `/${p.collection}/${p.slug}`), ...site.registry.entities.filter((e) => e.linkable !== false).map((e) => e.href)]);
  const errors: string[] = [];
  for (const { file, href } of hrefs) {
    const path = href.split(/[?#]/)[0];
    if (/\.[a-z0-9]+$/i.test(path) || routes.includes(path) || pages.has(path)) continue;
    errors.push(`${file}: link ${path} does not lead to a page`);
  }
  return errors;
}
