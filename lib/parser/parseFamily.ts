import matter from "gray-matter";
import { slugify } from "./slugify";

export interface ParsedPerson {
  tempId: number;
  parentTempId: number | null;
  name: string;
  nickname: string | null;
  spouseName: string | null;
  spouseBirth: number | null;
  spouseDeath: number | null;
  birthYear: number | null;
  deathYear: number | null;
  isCasualty: boolean;
  casualtyNote: string | null;
  generation: number;
  siblingOrder: number;
  notes: string | null;
  bio: string | null;
}

export interface ParsedFamily {
  slug: string;
  surname: string;
  branch: string | null;
  founderName: string | null;
  story: string | null;
  description: string | null;
  /** „## Записи Радована Милића“: the house's records from Милић 2024, verbatim (lib/tree/records.ts). */
  records: string | null;
  treeNumber: number | null;
  clan: string | null;
  pdfPages: string | null;
  notes: string | null;
  people: ParsedPerson[];
  rawFrontmatterTitle: string;
}

// Try headings in priority order; the first one that yields a non-empty
// indented bullet block wins.
const TREE_HEADINGS_PRIORITY: RegExp[] = [
  /породично\s+стабло\s*\(текстуални\s+приказ\)/i,
  /породично\s+стабло/i,
  /чланови\s+породице/i,
];

interface BulletLine {
  depth: number;
  text: string;
  hasCasualtyMark: boolean;
}

function collectBulletsFromHeading(lines: string[], headingIdx: number): BulletLine[] {
  const bullets: BulletLine[] = [];
  for (let i = headingIdx + 1; i < lines.length; i++) {
    const line = lines[i];
    if (/^#+\s/.test(line)) break;
    const match = line.match(/^(\s*)-\s+(.*)$/);
    if (!match) {
      if (bullets.length > 0 && line.trim() === "") continue;
      if (bullets.length > 0 && !/^\s/.test(line) && line.trim() !== "") break;
      continue;
    }
    const indent = match[1].length;
    const depth = Math.floor(indent / 2);
    const raw = match[2].trim();
    bullets.push({
      depth,
      text: raw,
      hasCasualtyMark: /⚔️|⚔/.test(raw),
    });
  }
  return bullets;
}

function extractTreeSection(body: string): BulletLine[] {
  const lines = body.split(/\r?\n/);

  // Find every heading and its content; try priority headings in order.
  const headings: { idx: number; text: string }[] = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!/^##\s/.test(line)) continue;
    headings.push({ idx: i, text: line.replace(/^#+\s*/, "") });
  }

  for (const headingRe of TREE_HEADINGS_PRIORITY) {
    for (const h of headings) {
      if (!headingRe.test(h.text)) continue;
      const bullets = collectBulletsFromHeading(lines, h.idx);
      if (bullets.length > 0) return bullets;
    }
  }
  return [];
}

// Parse a single bullet's text into person fields.
// Examples it must handle:
//   "**Крста Крстић** (~1818–1828. рођ.)"
//   "**Јован (Панчић)** (1860–1921) × Стебак (1871–1945)"
//   "Стева (1946–2007)"
//   "Миладин (Ратко) (1922–) × Ретка (1961) → живео у Приштини (1989–1993)"
//   "ВЕЛИШ (ЗУНА) — родоначелник"
//   "Тихомир (1927–1949) — умро 1949."
export function parseBulletText(raw: string): Omit<
  ParsedPerson,
  "tempId" | "parentTempId" | "generation" | "siblingOrder"
> {
  // Strip bold/italic markers and casualty emoji
  let s = raw
    .replace(/\*\*/g, "")
    .replace(/__/g, "")
    .replace(/⚔️|⚔/g, "")
    .replace(/\s+/g, " ")
    .trim();

  const isCasualty = /⚔️|⚔/.test(raw);
  let casualtyNote: string | null = null;

  // Pull notes after em-dash or arrow first, so a note after the spouse ("× Верица (1971) — занимање") survives
  let notes: string | null = null;
  const dashIdx = s.search(/—|→|--/);
  if (dashIdx !== -1) {
    notes = s.slice(dashIdx + 1).trim().replace(/^[—→\-]\s*/, "");
    s = s.slice(0, dashIdx).trim();
    if (isCasualty) casualtyNote = notes;
  }

  // Split off spouse: "× SPOUSE (years)" — everything after the first ×
  let spouseName: string | null = null;
  let spouseBirth: number | null = null;
  let spouseDeath: number | null = null;
  const spouseIdx = s.indexOf("×");
  if (spouseIdx !== -1) {
    const spousePart = s.slice(spouseIdx + 1).trim();
    s = s.slice(0, spouseIdx).trim();
    const sp = parseNameAndDates(spousePart);
    spouseName = sp.name;
    spouseBirth = sp.birthYear;
    spouseDeath = sp.deathYear;
  }

  const { name, nickname, birthYear, deathYear } = parseNameAndDates(s);

  return {
    name: name || raw,
    nickname,
    spouseName,
    spouseBirth,
    spouseDeath,
    birthYear,
    deathYear,
    isCasualty,
    casualtyNote,
    notes,
    bio: null,
  };
}

function parseNameAndDates(s: string): {
  name: string;
  nickname: string | null;
  birthYear: number | null;
  deathYear: number | null;
} {
  let name = s;
  let nickname: string | null = null;
  let birthYear: number | null = null;
  let deathYear: number | null = null;

  // Find the rightmost parenthetical that looks like dates (contains digits).
  // We iterate parens from right to left because nicknames may also be in parens.
  const parenRegex = /\(([^()]+)\)/g;
  const parens: { content: string; start: number; end: number }[] = [];
  let m: RegExpExecArray | null;
  while ((m = parenRegex.exec(s)) !== null) {
    parens.push({ content: m[1], start: m.index, end: m.index + m[0].length });
  }

  // Date paren: has 4-digit year(s)
  let dateIdx = -1;
  for (let i = parens.length - 1; i >= 0; i--) {
    if (/\d{4}/.test(parens[i].content)) {
      dateIdx = i;
      break;
    }
  }
  if (dateIdx !== -1) {
    const dateP = parens[dateIdx];
    const years = dateP.content.match(/\d{4}/g);
    if (years) {
      // "(–1916)": a dash before the only year makes it the year of death
      const deathOnly = years.length === 1 && /^\s*[–—-]\s*\d{4}/.test(dateP.content);
      if (deathOnly) deathYear = parseInt(years[0], 10);
      else {
        birthYear = parseInt(years[0], 10);
        if (years.length >= 2) deathYear = parseInt(years[1], 10);
      }
    }
    name = (s.slice(0, dateP.start) + s.slice(dateP.end)).trim();
  }

  // Now look for nickname in remaining parens — first paren that's not dates
  for (const p of parens) {
    if (p.start >= (dateIdx !== -1 ? parens[dateIdx].start : Infinity)) continue;
    if (!/\d{4}/.test(p.content)) {
      nickname = p.content.trim();
      name = name.replace(`(${p.content})`, "").trim();
      break;
    }
  }

  name = name.replace(/\s+/g, " ").replace(/^[*\s]+|[*\s.,]+$/g, "").trim();
  return { name, nickname, birthYear, deathYear };
}

// Build parent-child tree from indented bullets.
function buildTree(bullets: BulletLine[]): ParsedPerson[] {
  // Normalize depths to start from 0
  const minDepth = Math.min(...bullets.map((b) => b.depth));
  const normalized = bullets.map((b) => ({ ...b, depth: b.depth - minDepth }));

  const result: ParsedPerson[] = [];
  // Stack of last-seen person per depth
  const stack: { tempId: number; depth: number }[] = [];
  const siblingCounter: Map<number, number> = new Map();

  normalized.forEach((b, idx) => {
    const tempId = idx;
    const parsed = parseBulletText(b.text);

    // Pop stack to current depth
    while (stack.length && stack[stack.length - 1].depth >= b.depth) {
      stack.pop();
    }
    const parentTempId = stack.length ? stack[stack.length - 1].tempId : null;
    const siblingKey = parentTempId ?? -1;
    const siblingOrder = siblingCounter.get(siblingKey) ?? 0;
    siblingCounter.set(siblingKey, siblingOrder + 1);

    result.push({
      tempId,
      parentTempId,
      generation: b.depth,
      siblingOrder,
      ...parsed,
    });
    stack.push({ tempId, depth: b.depth });
  });

  return result;
}

export function parseFamilyMarkdown(filename: string, raw: string): ParsedFamily {
  const { data, content } = matter(raw);
  const title = (data.title as string | undefined) ?? filename.replace(/\.md$/, "");

  // Frontmatter scalars from new ingestion
  const treeNumber =
    typeof data.treeNumber === "number" ? data.treeNumber : null;
  const clan = typeof data.clan === "string" ? data.clan : null;
  const pdfPagesFrontmatter =
    typeof data.pdfPages === "string" ? data.pdfPages : null;

  // ## Опис (new) — full narrative description
  let description: string | null = null;
  const descMatch = content.match(/##\s*Опис[^\n]*\n+([\s\S]*?)(?=\n##\s|$)/);
  if (descMatch) description = descMatch[1].trim();

  // ## Записи Радована Милића — the records of the third book, one paragraph each
  const recordsMatch = content.match(/##\s*Записи Радована Милића[^\n]*\n+([\s\S]*?)(?=\n##\s|$)/);
  const records = recordsMatch ? recordsMatch[1].trim() || null : null;

  // ## Родоначелник (legacy) intro
  let story: string | null = null;
  const storyMatch = content.match(/##\s*Родоначелник[^\n]*\n+([\s\S]*?)(?=\n##\s|$)/);
  if (storyMatch) story = storyMatch[1].trim();

  // ## Биографије — per-person blocks. Build a map name → bio.
  const bioMap = new Map<string, string>();
  const biosMatch = content.match(/##\s*Биографије[^\n]*\n+([\s\S]*?)(?=\n##\s|$)/);
  if (biosMatch) {
    const block = biosMatch[1];
    const subRe = /^###\s+(.+?)(?:\s*\((?:[^)]*)\))?\s*\n([\s\S]*?)(?=\n###\s|(?![\s\S]))/gm;
    let m: RegExpExecArray | null;
    while ((m = subRe.exec(block)) !== null) {
      const name = m[1].trim();
      const body = m[2].trim();
      if (name && body) bioMap.set(name.toLowerCase(), body);
    }
  }

  // pdfPages: prefer frontmatter, else inline "стр. NNN"
  let pdfPages: string | null = pdfPagesFrontmatter;
  if (!pdfPages) {
    const pdfMatch = content.match(/стр\.\s*([0-9–\-,\s]+)/);
    if (pdfMatch) pdfPages = `стр. ${pdfMatch[1].trim()}`;
  }

  // Notes section (legacy)
  let notes: string | null = null;
  const notesMatch = content.match(/##\s*Напомене[^\n]*\n+([\s\S]*?)(?=\n##\s|$)/);
  if (notesMatch) notes = notesMatch[1].trim();

  const bullets = extractTreeSection(content);
  const people = buildTree(bullets);

  // Attach bios by name (case-insensitive)
  for (const p of people) {
    const bio = bioMap.get(p.name.toLowerCase());
    if (bio) p.bio = bio;
  }

  // Founder name = first person, or from story
  const founderName = people[0]?.name ?? null;

  // Derive surname + branch — prefer Cyrillic title from frontmatter
  // (`Породица X` or `Породица X — Branch`), fall back to slugged filename.
  const baseFilename = filename.replace(/\.md$/, "");
  let surname: string;
  let branch: string | null = null;
  const titleMatch = title.match(/^Породица\s+(.+?)(?:\s*[—–-]\s*(.+))?$/);
  if (titleMatch) {
    surname = titleMatch[1].trim();
    branch = titleMatch[2]?.trim() || null;
  } else {
    const parts = baseFilename.split(/[\-–]/);
    surname = parts[0];
    branch = parts.length > 1 ? parts.slice(1).join(" ") : null;
  }

  return {
    slug: slugify(baseFilename),
    surname,
    branch,
    founderName,
    story,
    description,
    records,
    treeNumber,
    clan,
    pdfPages,
    notes,
    people,
    rawFrontmatterTitle: title,
  };
}
