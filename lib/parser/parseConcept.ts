import matter from "gray-matter";
import { slugify } from "./slugify";

export interface ParsedConcept {
  slug: string;
  title: string;
  body: string;
  summary: string;
  tags: string[];
  era: string | null;
  startYear: number | null;
  endYear: number | null;
}

const ERA_BY_FILENAME: Record<string, { era: string; start?: number; end?: number }> = {
  "Srpska Despotovina": { era: "DESPOTOVINA", start: 1402, end: 1459 },
  "Velika Seoba Srba": { era: "SEOBA", start: 1690, end: 1739 },
  "WWII u Sušici": { era: "WWII", start: 1941, end: 1945 },
  "Posleratna Sušica": { era: "POSLERATNA", start: 1944, end: 1998 },
};

export function parseConceptMarkdown(filename: string, raw: string): ParsedConcept {
  const { data, content } = matter(raw);
  const base = filename.replace(/\.md$/, "");
  const title = (data.title as string | undefined) ?? base;

  const firstHeadingMatch = content.match(/^#\s+(.+?)\n+([\s\S]*?)(?=\n##\s|\Z)/);
  const summary = firstHeadingMatch
    ? firstHeadingMatch[2].trim().split(/\n\n/)[0].slice(0, 400)
    : content.slice(0, 400);

  const eraInfo = ERA_BY_FILENAME[base];

  return {
    slug: slugify(base),
    title,
    body: content.trim(),
    summary,
    tags: (data.tags as string[] | undefined) ?? [],
    era: eraInfo?.era ?? null,
    startYear: eraInfo?.start ?? null,
    endYear: eraInfo?.end ?? null,
  };
}
