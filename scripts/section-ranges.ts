// scripts/section-ranges.ts
// Primary OCR half-page file ranges per section (in pdf-extract/text/).
// Inclusive ranges by page number; both -L and -R halves are read.
// OCR page numbers ≠ book page numbers; running-header headings repeat, so the
// content agent should skim its range and adjacent files to confirm boundaries.
export const sectionRanges: Record<string, { from: number; to: number; note: string }> = {
  "opste-odlike":      { from: 13, to: 19, note: "1.1–1.6 geo/climate/hydro/geology" },
  "selo-susica":       { from: 20, to: 28, note: "2.1–2.4 settlement, first records, traits" },
  "skola":             { from: 29, to: 33, note: "2.5 school building + 1998 opening" },
  "obicaji":           { from: 36, to: 45, note: "2.10 slava, Božić, Pročka, Đurđevdan" },
  "kulturni-zivot":    { from: 33, to: 36, note: "2.7–2.9 culture/sport/politics 1918–41" },
  "demografija":       { from: 25, to: 27, note: "2.3 migrations; also tables ~61–62" },
  "rat":               { from: 47, to: 51, note: "3.1–3.2 self-defense, parties" },
  "poginuli":          { from: 52, to: 58, note: "3.3 the fallen" },
  "posleratni-period": { from: 58, to: 64, note: "4.2–4.3 1953–98, zadruga" },
  "stanovnici":        { from: 65, to: 70, note: "5.x clans overview" },
  "prilozi":           { from: 95, to: 109, note: "glossary, war lists, bibliography, author note" },
  "_index":            { from: 1, to: 12, note: "front matter, recenzija, predgovor" },
};
