// Parse wiki/families/_index.md to map family filename → clan classification.

import { slugify } from "./slugify";

export type ClanKey =
  | "RAJKOVCANI"
  | "MARKOVCANI"
  | "OTHER_SERBIAN"
  | "ALBANIAN"
  | "ROMA"
  | "UNKNOWN";

const SECTION_TO_CLAN: { pattern: RegExp; clan: ClanKey }[] = [
  { pattern: /Крстић\s*\/\s*Рајковчани|Рајковчани\s*\(клан\)/i, clan: "RAJKOVCANI" },
  { pattern: /Марковчани\s*\(клан\)/i, clan: "MARKOVCANI" },
  { pattern: /Остале\s+српске\s+породице/i, clan: "OTHER_SERBIAN" },
  { pattern: /Албанске\s+породице/i, clan: "ALBANIAN" },
  { pattern: /Ромске\s+породице/i, clan: "ROMA" },
];

export interface ClanAssignment {
  filename: string;
  clan: ClanKey;
  hasWarCasualty: boolean;
  note: string | null;
}

export function parseClanIndex(rawMarkdown: string): Map<string, ClanAssignment> {
  const assignments = new Map<string, ClanAssignment>();
  const lines = rawMarkdown.split(/\r?\n/);

  let currentClan: ClanKey = "UNKNOWN";

  // Match wikilinks [[Name]] possibly followed by — note or table-cell note
  const wikilinkRe = /\[\[([^\]|]+)(?:\|[^\]]+)?\]\]/g;

  for (const line of lines) {
    const headingMatch = line.match(/^##\s+(.*)$/);
    if (headingMatch) {
      currentClan = "UNKNOWN";
      for (const entry of SECTION_TO_CLAN) {
        if (entry.pattern.test(headingMatch[1])) {
          currentClan = entry.clan;
          break;
        }
      }
      continue;
    }

    let m: RegExpExecArray | null;
    wikilinkRe.lastIndex = 0;
    while ((m = wikilinkRe.exec(line)) !== null) {
      const linkName = m[1].trim();
      if (linkName === "Susica PDF" || linkName.toLowerCase().startsWith("породице рома")) {
        // generic group page
      }
      // Skip non-family pages
      if (/^Крстић-Рајковчани$/i.test(linkName)) continue;
      if (/PDF$/i.test(linkName)) continue;

      // Note: rest of line after link (best effort)
      const hasWar = /⚔️|⚔/.test(line);
      const noteMatch = line.match(/\[\[[^\]]+\]\][^|]*?(?:—|\|)\s*([^|]+?)(?:\||$)/);
      const note = noteMatch ? noteMatch[1].trim().replace(/⚔️|⚔/g, "").trim() : null;

      if (!assignments.has(linkName)) {
        assignments.set(linkName, {
          filename: linkName,
          clan: currentClan,
          hasWarCasualty: hasWar,
          note: note || null,
        });
      }
    }
  }

  return assignments;
}

export function resolveClan(filename: string, index: Map<string, ClanAssignment>): ClanKey {
  const base = filename.replace(/\.md$/, "");
  // Direct match
  if (index.has(base)) return index.get(base)!.clan;
  // Try slug-level match
  const baseSlug = slugify(base);
  for (const [name, entry] of index.entries()) {
    if (slugify(name) === baseSlug) return entry.clan;
  }
  // Surname-prefix heuristic
  if (/^Крстић/.test(base)) return "RAJKOVCANI";
  if (/^Марковчани|^Столић|^Трајковић|^Петковић|^Максимовић/.test(base)) return "MARKOVCANI";
  if (/^(Красини|Јонал|Шабе|Шала|Тодаћ)/.test(base)) return "ALBANIAN";
  return "OTHER_SERBIAN";
}
