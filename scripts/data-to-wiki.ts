// Aggregate per-page JSON extracts into per-family canonical markdown.
// Writes to wiki/families/<Slug>.md, backing up existing files first.
//
// Usage: pnpm tsx scripts/data-to-wiki.ts

import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  writeFileSync,
  cpSync,
} from "node:fs";
import { join } from "node:path";
import { slugify } from "../lib/parser/slugify";

const EXTRACTED_DIR = join(process.cwd(), "data", "extracted");
const FAMILIES_DIR = join(process.cwd(), "wiki", "families");
const BACKUP_DIR = join(FAMILIES_DIR, `.backup-${new Date().toISOString().slice(0, 10)}`);

interface ExtractedPerson {
  name: string;
  nickname: string | null;
  parentName: string | null;
  birthYear: number | null;
  deathYear: number | null;
  spouseName: string | null;
  spouseBirth: number | null;
  spouseDeath: number | null;
  location: string | null;
  profession: string | null;
  isCasualty: boolean;
  bio: string | null;
  notes: string | null;
}

interface ExtractedFamily {
  name: string;
  branch: string | null;
  narrative: string;
  treeNumber: number | null;
  clan: string;
  people: ExtractedPerson[];
}

interface PageData {
  pageNumber: number;
  families: ExtractedFamily[];
  tables: string[];
}

interface AggregatedFamily {
  key: string;          // canonical key for grouping (surname + branch)
  name: string;
  branch: string | null;
  clan: string;
  treeNumber: number | null;
  narratives: { page: number; text: string }[];
  people: (ExtractedPerson & { sourcePage: number })[];
  sourcePages: number[];
}

function familyKey(f: ExtractedFamily): string {
  // Use treeNumber if present (most reliable), else surname+branch
  if (f.treeNumber !== null && f.treeNumber !== undefined) {
    return `tree-${f.treeNumber}`;
  }
  const surname = (f.name || "").trim();
  const branch = (f.branch || "").trim();
  return `${surname}__${branch}`.toLowerCase();
}

function filenameFor(f: AggregatedFamily): string {
  let base = f.name;
  if (f.branch) base += `-${f.branch}`;
  return slugify(base) + ".md";
}

function formatYear(n: number | null): string {
  return n !== null && n !== undefined ? String(n) : "";
}

function buildTreeBullets(people: ExtractedPerson[]): string {
  // Group by parentName (case-insensitive comparison)
  const norm = (s: string) => s.trim().toLowerCase();
  const byParent = new Map<string, ExtractedPerson[]>();
  for (const p of people) {
    const k = p.parentName ? norm(p.parentName) : "__root__";
    const arr = byParent.get(k) ?? [];
    arr.push(p);
    byParent.set(k, arr);
  }

  // Find roots: people whose parentName isn't in the people list
  const allNames = new Set(people.map((p) => norm(p.name)));
  const roots = people.filter(
    (p) => !p.parentName || !allNames.has(norm(p.parentName))
  );

  const lines: string[] = [];
  const visited = new Set<string>();
  function render(person: ExtractedPerson, depth: number) {
    const key = norm(person.name);
    if (visited.has(key)) return;
    visited.add(key);
    const indent = "  ".repeat(depth);
    const dates =
      person.birthYear || person.deathYear
        ? ` (${formatYear(person.birthYear)}${person.deathYear ? `–${person.deathYear}` : "–"})`
        : "";
    const spouse = person.spouseName
      ? ` × ${person.spouseName}${
          person.spouseBirth || person.spouseDeath
            ? ` (${formatYear(person.spouseBirth)}${person.spouseDeath ? `–${person.spouseDeath}` : "–"})`
            : ""
        }`
      : "";
    const cas = person.isCasualty ? " ⚔️" : "";
    const nick = person.nickname ? ` (${person.nickname})` : "";
    lines.push(`${indent}- **${person.name}**${nick}${dates}${spouse}${cas}`);
    const children = byParent.get(norm(person.name)) ?? [];
    for (const c of children) render(c, depth + 1);
  }
  for (const r of roots) render(r, 0);
  // Append any orphaned people not visited
  for (const p of people) {
    if (!visited.has(norm(p.name))) render(p, 0);
  }
  return lines.join("\n");
}

function buildMarkdown(f: AggregatedFamily): string {
  const today = new Date().toISOString().slice(0, 10);
  const title = f.branch ? `${f.name} — ${f.branch}` : f.name;

  const fm = [
    "---",
    `type: entity`,
    `title: "Породица ${title}"`,
    `created: ${today}`,
    `updated: ${today}`,
    `tags: [entity, family, genealogy, sušica]`,
    `status: complete`,
    `sources: ["wiki/sources/Susica PDF.md"]`,
    f.treeNumber !== null ? `treeNumber: ${f.treeNumber}` : null,
    `clan: ${f.clan}`,
    `pdfPages: "${f.sourcePages.join(", ")}"`,
    "---",
  ]
    .filter(Boolean)
    .join("\n");

  const heading = `# Породица ${title}`;
  const narrative = f.narratives
    .map((n) => n.text.trim())
    .filter(Boolean)
    .join("\n\n");

  const tree = buildTreeBullets(f.people);

  const bios = f.people
    .filter((p) => p.bio && p.bio.trim().length > 0)
    .map((p) => {
      const dates =
        p.birthYear || p.deathYear
          ? ` (${formatYear(p.birthYear)}${p.deathYear ? `–${p.deathYear}` : "–"})`
          : "";
      return `### ${p.name}${dates}\n${p.bio}`;
    })
    .join("\n\n");

  const parts = [
    fm,
    "",
    heading,
    "",
    "## Опис",
    "",
    narrative || "_Опис није забележен у овој верзији._",
    "",
    "## Породично стабло (текстуални приказ)",
    "",
    tree || "_Стабло није забележено._",
    "",
  ];
  if (bios) {
    parts.push("## Биографије", "", bios, "");
  }

  return parts.join("\n");
}

function main() {
  if (!existsSync(EXTRACTED_DIR)) {
    console.error(`❌ ${EXTRACTED_DIR} doesn't exist. Run pdf-vision-extract.ts first.`);
    process.exit(1);
  }
  const jsonFiles = readdirSync(EXTRACTED_DIR)
    .filter((f) => f.endsWith(".json"))
    .sort();
  if (jsonFiles.length === 0) {
    console.error("❌ No JSON in data/extracted/");
    process.exit(1);
  }
  console.log(`📥 Reading ${jsonFiles.length} page JSONs…`);

  // Aggregate
  const families = new Map<string, AggregatedFamily>();
  for (const file of jsonFiles) {
    const raw = readFileSync(join(EXTRACTED_DIR, file), "utf-8");
    const data = JSON.parse(raw) as PageData;
    for (const fam of data.families) {
      const key = familyKey(fam);
      let agg = families.get(key);
      if (!agg) {
        agg = {
          key,
          name: fam.name,
          branch: fam.branch,
          clan: fam.clan,
          treeNumber: fam.treeNumber,
          narratives: [],
          people: [],
          sourcePages: [],
        };
        families.set(key, agg);
      }
      if (fam.narrative?.trim()) {
        agg.narratives.push({ page: data.pageNumber, text: fam.narrative });
      }
      for (const p of fam.people) {
        agg.people.push({ ...p, sourcePage: data.pageNumber });
      }
      if (!agg.sourcePages.includes(data.pageNumber)) {
        agg.sourcePages.push(data.pageNumber);
      }
      // Prefer non-null branch + treeNumber
      if (!agg.branch && fam.branch) agg.branch = fam.branch;
      if (agg.treeNumber === null && fam.treeNumber !== null) agg.treeNumber = fam.treeNumber;
    }
  }

  // Dedup people within each family by (name, birthYear)
  for (const f of families.values()) {
    const seen = new Map<string, (typeof f.people)[number]>();
    for (const p of f.people) {
      const key = `${p.name.toLowerCase()}|${p.birthYear ?? ""}`;
      const existing = seen.get(key);
      if (!existing) {
        seen.set(key, p);
      } else {
        // Merge: prefer non-null fields
        for (const k of Object.keys(p) as (keyof typeof p)[]) {
          if (existing[k] === null && p[k] !== null) {
            // @ts-expect-error structural merge
            existing[k] = p[k];
          }
        }
      }
    }
    f.people = Array.from(seen.values());
  }

  console.log(`📊 Aggregated ${families.size} families.`);

  // Backup existing families
  if (existsSync(FAMILIES_DIR)) {
    const existingFiles = readdirSync(FAMILIES_DIR).filter((f) => f.endsWith(".md"));
    if (existingFiles.length > 0) {
      mkdirSync(BACKUP_DIR, { recursive: true });
      for (const ef of existingFiles) {
        if (ef.startsWith(".")) continue;
        cpSync(join(FAMILIES_DIR, ef), join(BACKUP_DIR, ef));
      }
      console.log(`🗄  Backed up ${existingFiles.length} files → ${BACKUP_DIR}`);
    }
  }

  // Write new files
  mkdirSync(FAMILIES_DIR, { recursive: true });
  let written = 0;
  for (const f of families.values()) {
    const fname = filenameFor(f);
    const path = join(FAMILIES_DIR, fname);
    writeFileSync(path, buildMarkdown(f), "utf-8");
    written++;
  }

  console.log(`✓ Wrote ${written} family markdown files.`);
  console.log(
    `   People total: ${Array.from(families.values()).reduce((s, f) => s + f.people.length, 0)}`
  );
}

main();
