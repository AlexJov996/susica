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

export type MestoKind = "voda" | "brdo" | "potez" | "objekat";

/** A place of the village land (spec §4.2): `coords` in percent of the cropped boundary sketch. */
export interface Mesto extends BasePage {
  type: "mesto";
  kind: MestoKind;
  coords: [number, number];
  /** True when the position comes from the book's directions, not from a name printed on the sketch. */
  approx: boolean;
  /** False for names that are ordinary words (Липе, Ступ, Брег): they link only through a wikilink. */
  autolink?: boolean;
  eras?: string[];
}

/** One of the six acts of the church's story. */
export interface Cin extends BasePage {
  type: "cin";
  order: 1 | 2 | 3 | 4 | 5 | 6;
  years: string;
  persons?: string[];
  places?: string[];
}

/** `wiki/atar/_atar.md`: the land as a whole, the procession route, names too slight for a page. */
export interface AtarIntro {
  summary: string;
  sources: string[];
  bodyHtml: string;
  route: string[];
  names: { name: string; text: string; source: string }[];
}

/** `wiki/crkva/_crkva.md`: the church as a whole, its people and its tokens. */
export interface CrkvaIntro {
  summary: string;
  sources: string[];
  bodyHtml: string;
  /** The picture the window scene opens on. */
  hero?: string;
  /** Which act tells each part of the floor plan. */
  plan: { part: FloorPart; cin: number }[];
  people: { name: string; role: string; ref?: string; cin: number }[];
  tokens: { title: string; photo: string; cin: number; text: string }[];
}

/** The parts the 1991 drawing of the foundations names. */
export type FloorPart = "oltar" | "naos" | "pilastri";

/** A theme of village life (`wiki/zivot/`). */
export interface Tema extends BasePage {
  type: "tema";
  order: number;
  /** False for titles that are ordinary words (Кућа, Јело): they link only through a wikilink. */
  autolink?: boolean;
}

/** A personality (`wiki/ljudi/`); `person` is the `kuca/slug` of the same man or woman in a tree. */
export interface Licnost extends BasePage {
  type: "licnost";
  order: number;
  role: string;
  born?: number;
  died?: number;
  person?: string;
}

/** One name on a memorial list, as the book prints it (surname first). */
export interface SpomenIme {
  name: string;
  ref?: string;
  note?: string;
}

/** A memorial group (`wiki/spomen/`): no page of its own, a section of `/spomen`. */
export interface SpomenGrupa extends BasePage {
  type: "spomen";
  order: number;
  years: string;
  names: SpomenIme[];
}

export interface TabelaKolona {
  key: string;
  label: string;
  num?: boolean;
}

/** One table of numbers (`wiki/brojevi/`): no page of its own, a section of `/brojevi`. */
export interface Tabela extends BasePage {
  type: "tabela";
  order: number;
  columns: TabelaKolona[];
  rows: Record<string, string | number | null>[];
  /** The book's own sum row, printed as given and never computed. */
  total?: Record<string, string | number | null>;
  chart?: { kind: "line" | "bar" | "pyramid"; x: string; y: string[] };
  notes?: string[];
  /** Years the page highlights (the home counter); their labels win when two collide on a chart. */
  istaknuto?: number[];
}

/** A document the books print (`wiki/dokumenti/`); `transcript` says whether the body is the book's text of it. */
export interface Dokument extends BasePage {
  type: "dokument";
  order: number;
  year: string;
  image?: string;
  images?: string[];
  transcript: boolean;
}

export interface RecnikRec {
  word: string;
  meaning: string;
  /** A wikilink target that tells the thing, e.g. `zivot:svadbe`. */
  vidi?: string;
}

/** `wiki/recnik.md`: Krstić's list of lesser-known words. */
export interface Recnik {
  summary: string;
  sources: string[];
  words: RecnikRec[];
  bodyMd: string;
}

/** `wiki/o-knjigama.md`: the two books. */
export interface OKnjigama {
  title: string;
  summary: string;
  sources: string[];
  bodyMd: string;
}
