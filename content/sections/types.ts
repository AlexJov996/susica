// content/sections/types.ts
export type Block =
  | { kind: "heading"; text: string }
  | { kind: "paragraph"; text: string }
  | { kind: "pullquote"; text: string; cite?: string }
  | { kind: "list"; ordered?: boolean; items: string[] }
  | { kind: "stat"; value: string; label: string };

export interface HeroMedia {
  /** Cyrillic, for accessibility + OG. */
  alt: string;
  /** English Nano Banana prompt (6-component). Build input only. */
  imagePrompt: string;
  /** English image-to-video motion direction. Build input only. */
  motionPrompt: string;
}

export interface SectionPage {
  slug: string;
  part: string;        // "Део 1" | "Део 2" | "Прилози" ...
  parent?: string;     // slug of parent; children indent under it in the TOC
  order: number;       // global nav ordering
  kicker: string;      // small uppercase label (Cyrillic)
  title: string;       // Cyrillic
  summary: string;     // lead paragraph (Cyrillic)
  hero: HeroMedia;
  blocks: Block[];
  links?: { href: string; label: string }[];
  sources?: string[];  // OCR page refs, provenance
}
