// Enrich backup wiki/families/*.md with narratives from Claude vision extraction.
// For each family file: parse surname/branch from frontmatter title, look up
// matching narrative(s) in data/extracted/page-*.json, insert as "## Опис" section.
//
// Idempotent: existing "## Опис" sections are replaced.

import matter from "gray-matter";
import {
  existsSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { slugify } from "../lib/parser/slugify";

const FAMILIES_DIR = join(process.cwd(), "wiki", "families");
const EXTRACTED_DIR = join(process.cwd(), "data", "extracted");

interface ExtractedFamily {
  name: string;
  branch: string | null;
  narrative: string | null;
  treeNumber?: number | null;
  clan?: string;
}

interface PageData {
  pageNumber: number;
  families: ExtractedFamily[];
}

interface NarrativeEntry {
  pages: number[];
  text: string;
  source: string; // for logging
}

function buildNarrativeMap(): Map<string, NarrativeEntry[]> {
  const map = new Map<string, NarrativeEntry[]>();
  const files = readdirSync(EXTRACTED_DIR)
    .filter((f) => f.endsWith(".json"))
    .sort();

  for (const file of files) {
    const raw = readFileSync(join(EXTRACTED_DIR, file), "utf-8");
    let data: PageData;
    try {
      data = JSON.parse(raw);
    } catch {
      continue;
    }
    if (!Array.isArray(data.families)) continue;

    for (const fam of data.families) {
      if (!fam.name || !fam.narrative) continue;
      const text = fam.narrative.trim();
      if (text.length < 40) continue; // skip trivially short fragments

      const surnameSlug = slugify(fam.name);
      const branchSlug = fam.branch ? slugify(fam.branch) : "";

      const keys: string[] = [];
      if (branchSlug) keys.push(`${surnameSlug}-${branchSlug}`);
      keys.push(surnameSlug); // also bare surname for fallback

      for (const key of keys) {
        const arr = map.get(key) ?? [];
        arr.push({
          pages: [data.pageNumber],
          text,
          source: `${fam.name}${fam.branch ? ` — ${fam.branch}` : ""} (page ${data.pageNumber})`,
        });
        map.set(key, arr);
      }
    }
  }
  return map;
}

function parseFrontmatterTitle(title: string): { surname: string; branch: string | null } {
  // Match "Породица X" or "Породица X — Y" or "Породица X (Latin)" or just "X"
  // Examples: "Породица Крстић–Стојан (Главни огранак)"
  let s = title.replace(/^Породица\s+/, "").trim();
  // Strip Latin alias in parens like "(Krstić)"
  s = s.replace(/\s*\([^)]*\)\s*$/, "").trim();
  // Split surname from branch on em-dash / en-dash / hyphen
  const parts = s.split(/\s*[—–-]\s*/);
  const surname = parts[0].trim();
  const branch = parts.length > 1 ? parts.slice(1).join(" ").trim() : null;
  return { surname, branch };
}

function buildKeysFromFile(
  filename: string,
  fmTitle: string
): { primary: string; fallback: string } {
  // Try frontmatter title first
  const { surname, branch } = parseFrontmatterTitle(fmTitle);
  const fmPrimary = branch ? `${slugify(surname)}-${slugify(branch)}` : slugify(surname);
  const fmFallback = slugify(surname);

  // Also try filename slug (handles cases where title parsing fails)
  const fileSlug = slugify(filename.replace(/\.md$/, ""));

  return {
    primary: fmPrimary,
    fallback: fmFallback || fileSlug,
  };
}

function insertOpisSection(md: string, narrative: string): string {
  // Find ## Опис section if exists
  const opisRegex = /(^|\n)##\s+Опис[^\n]*\n[\s\S]*?(?=\n##\s|\Z)/;
  const newSection = `\n## Опис\n\n${narrative}\n`;

  if (opisRegex.test(md)) {
    return md.replace(opisRegex, (match) => {
      // Replace existing ## Опис block
      const leadingNewline = match.startsWith("\n") ? "\n" : "";
      return leadingNewline + newSection.trim() + "\n";
    });
  }

  // Insert after the first H1 line; if no H1, after frontmatter
  const h1Match = md.match(/^(#\s+[^\n]+\n)/m);
  if (h1Match) {
    const insertAfter = (h1Match.index ?? 0) + h1Match[0].length;
    return md.slice(0, insertAfter) + newSection + md.slice(insertAfter);
  }
  // Insert after frontmatter
  const fmMatch = md.match(/^---\n[\s\S]*?\n---\n/);
  if (fmMatch) {
    const insertAfter = fmMatch[0].length;
    return md.slice(0, insertAfter) + newSection + md.slice(insertAfter);
  }
  return newSection + md;
}

function main() {
  if (!existsSync(EXTRACTED_DIR)) {
    console.error(`❌ ${EXTRACTED_DIR} missing`);
    process.exit(1);
  }
  if (!existsSync(FAMILIES_DIR)) {
    console.error(`❌ ${FAMILIES_DIR} missing`);
    process.exit(1);
  }

  console.log("📥 Building narrative map from data/extracted…");
  const narratives = buildNarrativeMap();
  console.log(`   ${narratives.size} unique narrative keys\n`);

  const files = readdirSync(FAMILIES_DIR).filter(
    (f) => f.endsWith(".md") && f !== "_index.md"
  );

  let matched = 0;
  let primaryHit = 0;
  let fallbackHit = 0;
  let missed = 0;
  const missList: string[] = [];

  for (const file of files) {
    const path = join(FAMILIES_DIR, file);
    const raw = readFileSync(path, "utf-8");
    let parsed;
    try {
      parsed = matter(raw);
    } catch (err) {
      console.warn(`  ⚠ ${file}: frontmatter parse error`);
      continue;
    }
    const title = String(parsed.data.title ?? file.replace(/\.md$/, ""));
    const { primary, fallback } = buildKeysFromFile(file, title);

    let hits: NarrativeEntry[] | undefined;
    let usedKey = "";
    if (narratives.has(primary)) {
      hits = narratives.get(primary);
      usedKey = primary;
      primaryHit++;
    } else if (
      narratives.has(fallback) &&
      (narratives.get(fallback)?.length ?? 0) <= 3
    ) {
      // Only use bare-surname fallback when narrative is specific (≤3 entries);
      // otherwise dumping all branches' narratives pollutes the page.
      hits = narratives.get(fallback);
      usedKey = fallback;
      fallbackHit++;
    }

    if (!hits || hits.length === 0) {
      missed++;
      missList.push(file);
      continue;
    }

    // Concatenate distinct narratives (dedupe by first 80 chars)
    const seen = new Set<string>();
    const texts: string[] = [];
    const allPages: number[] = [];
    for (const h of hits) {
      const key = h.text.slice(0, 80);
      if (seen.has(key)) continue;
      seen.add(key);
      texts.push(h.text);
      allPages.push(...h.pages);
    }
    const combined = texts.join("\n\n");

    const updated = insertOpisSection(raw, combined);
    writeFileSync(path, updated, "utf-8");
    matched++;
    console.log(
      `  ✓ ${file} ← ${hits.length} narrative(s) [${usedKey}] (pages ${[...new Set(allPages)].sort().join(", ")})`
    );
  }

  console.log(
    `\n✨ Done. Matched ${matched} (${primaryHit} primary, ${fallbackHit} fallback), missed ${missed}.`
  );
  if (missList.length) {
    console.log(`\nNo narrative found for:`);
    missList.slice(0, 30).forEach((f) => console.log(`  - ${f}`));
    if (missList.length > 30) console.log(`  ... and ${missList.length - 30} more`);
  }
}

main();
