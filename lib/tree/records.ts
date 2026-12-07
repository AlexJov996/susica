// The records of Радован С. Милић, „Записи о српским породицама из Добротина и Сушице“ (Београд 2024), in a house's
// family file under „## Записи Радована Милића“: one paragraph per record, verbatim, ending with „{стр. N}“ (the page
// it starts on); `### ` lines are the book's own headings (Рајковчани, Марковчани …). A record whose bold head is a
// wikilink `**[[кућа/особа|ПРЕЗИМЕ Отац Име]]**` is that tree person's record and also shows on the person's page.
// Records are a source, like a document: only their hand-written links lead anywhere (no automatic linking).
import { renderMarkdown } from "@/lib/content/load";
import { translateWikilinks } from "@/lib/links/autolink";
import type { Registry } from "@/lib/links/registry";

export const MILIC_BOOK = "Радован С. Милић, „Записи о српским породицама из Добротина и Сушице на Косову и Метохији“, Београд 2024";

export type RecordBlock = { kind: "h"; text: string } | { kind: "r"; md: string; page: number | null; person: string | null };

const PAGE = /\s*\{стр\.\s*(\d+)\}\s*$/;
// the book marks some heads with stars („\***ДАНИЋ …“, „\*\*\*\* **МАКСИМОВИЋ …“); they come before the bold head
const HEAD_LINK = /^(?:\\\*)*\s*\*\*\[\[([a-z0-9-]+\/[a-z0-9-]+)\|/;

export function parseRecords(records: string | null): RecordBlock[] {
  if (!records) return [];
  return records
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .filter(Boolean)
    .map((b): RecordBlock => {
      if (/^###\s/.test(b) && !b.includes("\n")) return { kind: "h", text: b.replace(/^###\s+/, "") };
      const page = PAGE.exec(b);
      return { kind: "r", md: b.replace(PAGE, ""), page: page ? Number(page[1]) : null, person: HEAD_LINK.exec(b)?.[1] ?? null };
    });
}

export interface RenderedRecord {
  html: string;
  page: number | null;
  person: string | null;
}

/** One record as HTML (its wikilinks resolved), plus the links that lead nowhere. */
export function renderRecord(r: Extract<RecordBlock, { kind: "r" }>, registry: Registry): RenderedRecord & { unresolved: string[] } {
  const wiki = translateWikilinks(r.md, registry);
  return { html: renderMarkdown(wiki.md), page: r.page, person: r.person, unresolved: wiki.unresolved.map((u) => u.text) };
}

/** The pages a house's records span, for its sources line („стр. 144–145“). */
export function recordPages(blocks: RecordBlock[]): string | null {
  const pages = blocks.flatMap((b) => (b.kind === "r" && b.page ? [b.page] : []));
  if (!pages.length) return null;
  const lo = Math.min(...pages);
  const hi = Math.max(...pages);
  return lo === hi ? `стр. ${lo}` : `стр. ${lo}–${hi}`;
}
