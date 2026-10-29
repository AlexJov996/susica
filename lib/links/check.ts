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
