// Frontmatter contracts for the wiki collections the new site reads (spec §4.2).

export type Collection = "letopis" | "atar" | "crkva" | "zivot" | "ljudi" | "spomen" | "dokumenti" | "brojevi";

export interface BasePage {
  type: string;
  title: string;
  slug: string;
  summary: string;
  hero?: string;
  sources: string[];
  related?: string[];
  aliases?: string[];
  created?: string;
  updated?: string;
  order?: number;
  bodyMd: string;
  bodyHtml: string;
  /** Absolute path of the source file, for error messages. */
  file: string;
  collection: Collection;
}

export interface Tacka extends BasePage {
  type: "tacka";
  year: number | string;
  yearLabel: string;
  order: number;
  onHome: boolean;
  persons?: string[];
  places?: string[];
  documents?: string[];
}
