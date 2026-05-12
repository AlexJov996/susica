// Convert per-family Claude extractions (data/families-claude/family-NN.json)
// into canonical wiki/families/*.md files.
//
// Replaces existing wiki/families/*.md content while keeping the backup intact.
// Frontmatter title uses Cyrillic name+branch. Tree built from parentName links.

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

const INPUT_DIR = join(process.cwd(), "data", "families-claude");
const FAMILIES_DIR = join(process.cwd(), "wiki", "families");
const BACKUP_DIR = join(FAMILIES_DIR, `.backup-extracted-${new Date().toISOString().slice(0, 10)}`);

interface ExtractedPerson {
  name: string;
  nickname: string | null;
  parentName: string | null;
  birthYear: number | null;
  deathYear: number | null;
  spouseName: string | null;
  spouseBirth: number | null;
  spouseDeath: number | null;
  isCasualty: boolean;
  notes: string | null;
}

interface ExtractedFamily {
  id: number;
  halfPages: string[];
  name: string;
  branch: string | null;
  treeNumber: number | null;
  clan: string;
  founderName: string | null;
  narrative: string;
  people: ExtractedPerson[];
}

function fmtYear(n: number | null | undefined): string {
  return n != null ? String(n) : "";
}

function formatDates(p: ExtractedPerson): string {
  if (p.birthYear || p.deathYear) {
    return ` (${fmtYear(p.birthYear)}${p.deathYear ? `–${p.deathYear}` : "–"})`;
  }
  return "";
}

function formatSpouse(p: ExtractedPerson): string {
  if (!p.spouseName) return "";
  if (p.spouseBirth || p.spouseDeath) {
    return ` × ${p.spouseName} (${fmtYear(p.spouseBirth)}${p.spouseDeath ? `–${p.spouseDeath}` : "–"})`;
  }
  return ` × ${p.spouseName}`;
}

function buildTreeBullets(people: ExtractedPerson[]): string {
  const norm = (s: string) => s.trim().toLowerCase();
  const byParent = new Map<string, ExtractedPerson[]>();
  const allNames = new Set(people.map((p) => norm(p.name)));

  for (const p of people) {
    const k = p.parentName ? norm(p.parentName) : "__root__";
    if (p.parentName && !allNames.has(k)) {
      // parent not in list — treat as orphan/root
      const arr = byParent.get("__root__") ?? [];
      arr.push(p);
      byParent.set("__root__", arr);
    } else {
      const arr = byParent.get(k) ?? [];
      arr.push(p);
      byParent.set(k, arr);
    }
  }

  const roots = byParent.get("__root__") ?? [];
  const lines: string[] = [];
  const visited = new Set<string>();
  function render(person: ExtractedPerson, depth: number) {
    const key = norm(person.name);
    if (visited.has(key)) return;
    visited.add(key);
    const indent = "  ".repeat(depth);
    const nick = person.nickname ? ` (${person.nickname})` : "";
    const cas = person.isCasualty ? " ⚔️" : "";
    lines.push(`${indent}- **${person.name}**${nick}${formatDates(person)}${formatSpouse(person)}${cas}`);
    const children = byParent.get(key) ?? [];
    for (const c of children) render(c, depth + 1);
  }
  for (const r of roots) render(r, 0);
  // Append any unvisited (orphans whose parentName was missing entirely)
  for (const p of people) {
    if (!visited.has(norm(p.name))) render(p, 0);
  }
  return lines.join("\n");
}

function filenameFor(f: ExtractedFamily): string {
  let base = f.name;
  if (f.branch) base += `-${f.branch}`;
  // Preserve Cyrillic filename like backup did (Obsidian-friendly)
  // But also need to be filesystem-safe — replace problematic chars
  return base.replace(/[/\\:*?"<>|]/g, "").trim() + ".md";
}

function buildMarkdown(f: ExtractedFamily): string {
  const today = new Date().toISOString().slice(0, 10);
  const titleBase = f.branch ? `${f.name} — ${f.branch}` : f.name;

  const fm = [
    "---",
    "type: entity",
    `title: "Породица ${titleBase}"`,
    `created: ${today}`,
    `updated: ${today}`,
    "tags: [entity, family, genealogy, sušica]",
    'sources: ["wiki/sources/Susica PDF.md"]',
    "status: complete",
    f.treeNumber != null ? `treeNumber: ${f.treeNumber}` : null,
    `clan: ${f.clan}`,
    `pdfPages: "${[...new Set(f.halfPages.map((h) => h.match(/^\d+/)?.[0]).filter(Boolean))].join(", ")}"`,
    "---",
  ]
    .filter(Boolean)
    .join("\n");

  const tree = buildTreeBullets(f.people);

  const parts = [
    fm,
    "",
    `# Породица ${titleBase}`,
    "",
    "## Опис",
    "",
    f.narrative.trim() || "_Опис није забележен._",
    "",
    "## Породично стабло (текстуални приказ)",
    "",
    tree || "_Стабло није забележено._",
    "",
  ];

  return parts.join("\n");
}

function main() {
  if (!existsSync(INPUT_DIR)) {
    console.error(`❌ ${INPUT_DIR} missing — run extract-families.ts first`);
    process.exit(1);
  }

  const files = readdirSync(INPUT_DIR)
    .filter((f) => f.startsWith("family-") && f.endsWith(".json"))
    .sort();
  console.log(`📥 Reading ${files.length} family JSONs`);

  // Backup current wiki/families
  if (existsSync(FAMILIES_DIR)) {
    const existing = readdirSync(FAMILIES_DIR).filter(
      (f) => f.endsWith(".md") && !f.startsWith(".")
    );
    if (existing.length > 0) {
      mkdirSync(BACKUP_DIR, { recursive: true });
      for (const ef of existing) {
        cpSync(join(FAMILIES_DIR, ef), join(BACKUP_DIR, ef));
      }
      console.log(`🗄  Backed up ${existing.length} files → ${BACKUP_DIR}`);
    }
  }

  // Track which surnames we've written so we can detect duplicate slugs
  const slugCount = new Map<string, number>();
  let written = 0;
  let totalPeople = 0;

  for (const file of files) {
    const path = join(INPUT_DIR, file);
    const data = JSON.parse(readFileSync(path, "utf-8")) as ExtractedFamily;

    let fname = filenameFor(data);
    // Disambiguate duplicate filenames
    const baseSlug = fname.replace(/\.md$/, "");
    const count = slugCount.get(baseSlug) ?? 0;
    slugCount.set(baseSlug, count + 1);
    if (count > 0) {
      fname = `${baseSlug}-${count + 1}.md`;
    }

    const outPath = join(FAMILIES_DIR, fname);
    writeFileSync(outPath, buildMarkdown(data), "utf-8");
    written++;
    totalPeople += data.people.length;
    console.log(
      `  ✓ ${fname}  ${data.name}${data.branch ? "/" + data.branch : ""} (${data.people.length} people)`
    );
  }

  console.log(`\n✨ Wrote ${written} family files, ${totalPeople} people total.`);
}

main();
