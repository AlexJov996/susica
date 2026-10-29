# Faza 5b — Бројеви, Документи, Галерија, Речник, О књигама: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The archive half of the site, five sections:
- **Бројеви** (`/brojevi`): the village in numbers, as charts and tables.
- **Документи** (`/dokumenti`, `/dokumenti/[slug]`): the facsimiles the books print, each with the book's transcription and context.
- **Галерија** (`/galerija`): every photo of the registry, grouped by the part of the book it comes from, each leading to the pages that use it.
- **Речник** (`/recnik`): Krstić's list of lesser-known words.
- **О књигама** (`/o-knjigama`): the two books, their authors and reviewers, and how to cite them.

All five switch on in the footer and the registry, and `/monografija` leads to `/o-knjigama`. With this, every item in the spec's navigation and footer exists.

**Architecture:**
- **Бројеви:** `wiki/brojevi/*.md` (the collection already exists, with `popisi.md` feeding the home counter). Each file carries one table in frontmatter, under a generic contract (`columns`, `rows`, optional `chart`). A table has no page of its own: its href is `/brojevi#<slug>`, the same rule as spomen groups.
- **Charts:** server-rendered SVG components with no chart library (spec §3: no new frameworks). Every chart sits next to its table; on a phone a table becomes a list (spec §7).
- **Документи:** a normal collection (`type: dokument`).
- **Галерија:** built from `wiki/photos.md` plus a reverse index of where each photo appears (heroes and `![[…]]` embeds of every page).
- **Речник and О књигама:** single files at the wiki root (`wiki/recnik.md`, `wiki/o-knjigama.md`, as spec §4.2 names them). They are read by their own loaders and rendered through the site's wikilink and autolink pipeline, so their links are checked like any page.
- No database change.

**Tech Stack:** Next.js 15 App Router, gray-matter plus the existing markdown renderer, SVG, Tailwind, Vitest.

**Spec:** `docs/superpowers/specs/2026-10-29-susica-redesign-design.md`. Relevant sections:
- §2 goal 5;
- §4.1 (numbers live as YAML tables in `wiki/brojevi/*.md`);
- §4.2 `dokumenti`, `brojevi`, `recnik.md`, `o-knjigama.md`;
- §5 routes, footer, `/monografija*` → `/o-knjigama`;
- §6 linking;
- §7 (tables become lists on a phone; tabular figures);
- §9 phase 5;
- §10 (the gallery may come in phase 5).

## Sources

- **Бројеви:**
  - Крстић 1998 has five tables:
    - табела 13 „Исељени Сушичани после II светског рата“ (`pdf-extract/text/page-064-L.md`, 22 places, 99 families);
    - табела 14 „Становништво и домаћинства“ (1948–1991);
    - табела 15 „Становништво по националном саставу“ (1971–1991);
    - табела 16 „Становништво према полу и старости у 1991.“ (all three on `page-065-L.md`);
    - табеле 17–18 (1991, basic groups and agricultural households) on the following pages.
  - Јевтић 2020:
    - the 1455 defter (part 1, l.219);
    - the 1912 list of households (part 4, l.265–284);
    - the September 1945 survey, 66 homes and 555 people (part 2, l.63; facsimile `jevtic/4-41`);
    - clans and number of families in 1932, after Урошевић (part 4, l.292–313);
    - the lists of people with a college or university degree (part 2, l.497–600).
  - The existing `wiki/brojevi/popisi.md` (its figures are 575 → 757 → 614; see the project memory).
- **Документи:** Јевтић 2020, part 4 „Прилози и документа“ (`susica-4.txt` l.225–316), and the facsimiles in `wiki/photos.md`:
  - `jevtic/1-11` and `4-31`: the Gračanica charter;
  - `4-32`: the defter page;
  - `4-33`: the report of the teacher Рајко Вучић, 1912;
  - `4-34`: the certificate of the Gračanica municipal people's committee, 25 August 1945;
  - `4-35`: Нушић's page on Sušica;
  - `4-36` … `4-40`: the obituary and notes of прота Спасић;
  - `4-41`: the 1945 statistical survey;
  - `4-42`: the decision dissolving the СРЗ;
  - `4-44`: the 1978 report in „Јединство“.

  Also the texts the appendix prints without a facsimile: „Зулуми“ (Станковић) and Урошевић's „Косово“.
- **Речник:** Крстић 1998, „Речник мање познатих речи“, book pp. 211–212 (`pdf-extract/text/page-107-R.md`, `page-108-L.md`). The old `wiki/concepts/Recnik Manje Poznatih Reči.md` is garbled: **do not use it.**
- **О књигама:**
  - Крстић: the masthead, publishers, donors and review (`page-001…003`), „Реч аутора“, „Предговор“.
  - Јевтић: the colophon (part 1, l.1–60), the introduction, „Извори“ and „Литература“ (part 4, l.795–829), and the three reviews (part 4, l.830–966: „Стваралачки украс на лицу Сушице“, „Сушички векови опстанка. Монографија о Сушици Ђорђа и Небојше Јевтића“, „Изузетан допринос у изучавању српских села“).

## Global Constraints

- **Language and sources:**
  - All UI text is Serbian Cyrillic.
  - Every number, word, date and name comes from a book.
  - Longer passages are quoted (`> … <cite>Јевтић, 2020</cite>`), not retold.
  - Where the books differ, both are kept.
- **Numbers:**
  - Copy every figure exactly as printed, including the book's own sums. If a sum does not add up, keep the book's figure and add a `note` that says so; never correct it.
  - A chart never shows a value the table does not have: no interpolation and no smoothing.
  - Missing values stay empty (`null`), not zero.
- **Документи:**
  - A transcript appears only where a book prints the text.
  - Where the book shows only the facsimile, the page shows the facsimile, the book's caption and its sentences about the document, plus the note „Препис није дат у књизи.“
  - Nothing is read off an image and passed off as the book's text.
- **Галерија:**
  - Photos marked `skip` in the registry are left out.
  - A photo without a caption shows „Јевтић 2020, фото-прилог“ (spec §3).
  - Every photo carries its source.
- **Database:** **no `db push`, no `db:seed`, no schema change.**
- **Reading:** tokens and reading rules as before.
  - Charts carry `role="img"`, an `aria-label` that states what they show, and the table next to them.
  - Chart colours come from the Film tokens.
  - Contrast ≥ 4.5:1 for text and ≥ 3:1 for chart marks.
- **Checks after every task:** `pnpm check:links`, `pnpm test` and `pnpm exec tsc --noEmit` stay clean. Write the test first.
- **Workflow:**
  - Work on the branch `redesign/faza-5b`.
  - Content is written by subagents with a brief, as in phase 5a. Every quote is checked verbatim against the book texts by script before commit.
  - Production only on the owner's word.

## Review Focus

1. **A table whose book sum does not match its rows** (table 13 says 99 families; Јевтић's degree lists skip numbers). The page must show the book's sum, flag the mismatch in a note, and never print a computed total as if the book gave it. Tested in Task 1 (the contract keeps `total` apart from the rows) and checked over the content in Task 4.
2. **Missing values in a series:** 1455 and 1912 have houses but no people; 1991 has no Albanians because of the boycott. The line chart must break or skip the point, not draw a zero. The table shows „—“. Tested in Task 2.
3. **The gallery at about 200 photos:**
   - a phone must not download 200 full images: `next/image` with lazy loading and `sizes`;
   - a photo used on no page still shows, without a „Где се појављује“ line;
   - a photo used on several pages lists them all.
   Tested in Task 3, checked in the browser in Task 8.
4. **Glossary words that are also places or ordinary words** („појата“, „кладенац“, „трем“): a glossary entry must never autolink across the site. The glossary itself may link a word to a theme by hand (`vidi`). Tested in Task 1.
5. **`/monografija` and old deep links** (`/monografija/...`) lead to `/o-knjigama` permanently, and the home counter keeps working after `popisi.md` moves to the generic table contract. Tested in Task 7.

---

### Task 1: Contracts for tables, documents, the glossary and the books page

**Files:**
- Modify:
  - `lib/content/types.ts`
  - `lib/content/load.ts`
  - `lib/links/site.ts`
  - `lib/links/check.ts`
  - `scripts/check-links.ts`
  - `wiki/brojevi/popisi.md` (to the generic contract)
  - `app/(novi)/page.tsx` and `components/home/Census.tsx` (read the generic rows)
- Test: `tests/content/arhiva.test.ts`

**Interfaces:**
- Produces:
  - `interface TabelaKolona { key: string; label: string; num?: boolean }`.
  - `interface Tabela extends BasePage { type: "tabela"; order: number; columns: TabelaKolona[]; rows: Record<string, string | number | null>[]; total?: Record<string, string | number | null>; chart?: { kind: "line" | "bar" | "pyramid"; x: string; y: string[] }; notes?: string[] }`.
    - `total` is the book's own sum row, printed as given and never computed.
    - Validation: every row key is a column key; `chart.x` and each `chart.y` are column keys; and a `y` column must have `num: true`.
  - `hrefFor("brojevi", slug)` → `/brojevi#<slug>`.
  - `interface Dokument extends BasePage { type: "dokument"; order: number; year: string; image?: string; images?: string[]; transcript: boolean }`.
    - `transcript: true` means the body holds the book's printed text of the document.
    - `transcript: false` makes the page show „Препис није дат у књизи.“
  - `interface RecnikRec { word: string; meaning: string; vidi?: string }`.
    - `vidi` is a wikilink target such as `zivot:svadbe`.
  - `interface Recnik { summary: string; sources: string[]; words: RecnikRec[]; bodyMd: string }`, read by `loadRecnik(root?)` from `wiki/recnik.md`.
  - `interface OKnjigama { title: string; summary: string; sources: string[]; bodyMd: string }`, read by `loadOKnjigama(root?)` from `wiki/o-knjigama.md`.
  - `renderInSite(md: string, site: Site, selfKey?: string): { html: string; links: string[]; unresolved: { text: string }[] }` in `lib/links/site.ts`: wikilinks plus autolink, the same pipeline pages use.
  - `checkStandalone(name: string, r: ReturnType<typeof renderInSite>): string[]` in `lib/links/check.ts`: one error per unresolved wikilink. `scripts/check-links.ts` runs it on the glossary (the body and each `vidi`) and on the books page.
  - `popisi.md` becomes:
    - columns `godina`, `kuce`, `zitelji`, `napomena`;
    - the same rows plus 1945 (66 homes, 555 people, from Јевтић part 2);
    - `chart: { kind: line, x: godina, y: [zitelji] }`.

    `istaknuto` stays a top-level field for the home counter.

- [ ] **Step 1: Write the failing tests:**
  - A fixture table with a row key not in `columns` throws, naming the file.
  - A `chart.y` column without `num` throws.
  - `total` is kept as written (rows summing to 98 with total 99 stay 99).
  - `hrefFor("brojevi", "popisi")` is `/brojevi#popisi`.
  - A `dokument` without `year`, or without a boolean `transcript`, throws.
  - `loadRecnik` returns words in file order, and an entry without `meaning` throws.
  - `renderInSite("Види [[letopis:1455-defter|дефтер]]", site)` links `/letopis/1455-defter`, while `[[letopis:nema]]` comes back in `unresolved`.
  - A glossary word („појата“) never becomes an alias in the registry: autolink over „код појате“ in a page adds no `/recnik` link.
  - The home page fixture with the new `popisi.md` shape still yields 575, 757 and 614 for 1948, 1961 and 1991.
- [ ] **Step 2: Run** `pnpm test tests/content/arhiva.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** the contracts, loaders and checks; migrate `popisi.md`; adapt the home page and `Census` to read `rows`.
- [ ] **Step 4: Run** `pnpm test`, `tsc` and `pnpm check:links`. Expected: clean, and the home page renders the same three figures.
- [ ] **Step 5: Commit** `feat(arhiva): contracts for tables, documents, glossary and the books page`

### Task 2: Charts and tables

**Files:**
- Create:
  - `components/brojevi/LineChart.tsx`
  - `components/brojevi/BarChart.tsx`
  - `components/brojevi/Pyramid.tsx`
  - `components/brojevi/DataTable.tsx`
  - `components/brojevi/TableBlock.tsx`
- Modify: `app/globals.css`
- Test: `tests/brojevi/charts.test.tsx`

Before writing the components, load the `dataviz` skill and follow its form, colour and mark guidance within the Film tokens (dark ground; gold `--accent` for the main series, a second muted series where needed).

**Interfaces:**
- Consumes: `Tabela` (Task 1).
- Produces:
  - `<TableBlock table={Tabela} html={string} />`: a `<section id={slug} class="scroll-mt-32">` holding the heading, summary, chart (if `chart`), table, notes, the body html and sources.
  - The chart components take `(table: Tabela)` and return server-rendered SVG with `viewBox`, `role="img"` and an `aria-label` built from the title and the extremes („Пописи становништва: од 555 (1945) до 757 (1961)“).
- Chart behaviour:
  - **LineChart:** points only where the value is a number; the line breaks across `null`s; every point labelled with its value (few points, so label them all; no tooltips needed); x positions by year, proportional.
  - **BarChart:** horizontal bars sorted as the table gives them, the value at the bar's end.
  - **Pyramid:** two series from the columns `y[0]` (left) and `y[1]` (right), shared scale, age groups top-down as in the table. For table 16 the book gives „Мушко“ and „Свега“, so the content task stores „Женско“ as the book's figures allow. If the book gives no female column, the pyramid is not used; use a bar of „Свега“ and say so in a note. Never compute a column the book does not print.
- **DataTable:**
  - `<table>` with `<caption>`, numeric columns right-aligned with tabular figures, `null` shown as „—“, and the `total` row in `<tfoot>`;
  - below `sm`, each row becomes a `<dl>` card (CSS only, the same markup with `data-label` on cells).

- [ ] **Step 1: Write the failing tests:**
  - LineChart with rows `[1455: null, 1945: 555, 1948: 575, 1961: 757]`:
    - three `<circle>` points;
    - the labels 555, 575 and 757;
    - a path that does not start at 1455;
    - `aria-label` contains „757“.
  - A null between two numbers splits the path into two `M` segments.
  - BarChart keeps row order and prints each value.
  - DataTable prints „—“ for null and the `total` row in `tfoot`, and every `td` has `data-label`.
  - TableBlock renders `id` and `scroll-mt-32`.
- [ ] **Step 2: Run** `pnpm test tests/brojevi/charts.test.tsx`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** the tests and `tsc`. Expected: PASS, clean.
- [ ] **Step 5: Commit** `feat(brojevi): line, bar and pyramid charts with their tables`

### Task 3: Pages

**Files:**
- Create:
  - `app/(novi)/brojevi/page.tsx`
  - `app/(novi)/dokumenti/page.tsx`
  - `app/(novi)/dokumenti/[slug]/page.tsx`
  - `app/(novi)/galerija/page.tsx`
  - `app/(novi)/recnik/page.tsx`
  - `app/(novi)/o-knjigama/page.tsx`
  - `lib/content/gallery.ts`
  - `components/page/Documents.tsx`
- Modify:
  - `app/(novi)/letopis/[slug]/page.tsx` (block „Документ“ from the point's `documents`)
  - `scripts/check-links.ts` (`SOURCE_DIRS` gains `components/brojevi`)
- Test: `tests/arhiva/pages.test.tsx`

**Interfaces:**
- Consumes:
  - Tasks 1–2;
  - existing: `getPhoto`, `loadPhotos(): Map<string, PhotoMeta>` (`lib/content/photos.ts`), `Article`, `Breadcrumbs`, `Sources`, `MentionedIn`.
- Produces:
  - `galleryGroups(site: Site, photos: Map<string, PhotoMeta>): { key: string; title: string; photos: (PhotoMeta & { usedIn: { href: string; title: string }[] })[] }[]` in `lib/content/gallery.ts`.
    - Groups follow the registry's `source`, in this order: Јевтић део 1 „Географске, историјске и етничке карактеристике“, део 2 „Између прошлости и садашњости“, део 3 „Векови сјаја и таме сушичке цркве“, део 4 „Нови сјај новостаре цркве“, фото-прилог, then the atar sketch.
    - `usedIn` collects every page whose `hero` or `![[…]]` embeds is that file.
    - Rows with `skip` are dropped.
  - `<Documents items={{ href: string; title: string; year: string }[]} />` for letopis points.

Pages:
- **`/brojevi`:**
  - heading and one sentence;
  - jump links to each table;
  - every table as a `TableBlock` in `order`.
- **`/dokumenti`:** the documents in `order`, each with year, title, summary and a thumbnail of its facsimile.
- **`/dokumenti/[slug]`:**
  - `Article` with marker = `year`;
  - the facsimile(s) large, with the book's caption, above the body;
  - when `transcript` is false, the note „Препис није дат у књизи.“;
  - backlinks and prev/next by `order`.
- **`/galerija`:**
  - groups in order, each a responsive grid (`sizes` set, lazy loading);
  - each photo is a figure with its caption (or „Јевтић 2020, фото-прилог“), its source, and „Где се појављује“ links when `usedIn` is not empty.
- **`/recnik`:**
  - heading, summary and the book's introductory sentence (body);
  - the words as a `<dl>` in the book's order, `vidi` rendered as a link „види: <title>“;
  - sources.
- **`/o-knjigama`:** heading, then the body through `renderInSite` (two sections, one per book, reviews quoted), then sources.
- **Letopis point:** when `documents` resolve to dokument pages, show „Документ“ with links (like „Где“).

- [ ] **Step 1: Write the failing tests** with fixtures:
  - `/brojevi` renders two tables in order with ids and jump links.
  - `/dokumenti` links both documents; a document page with `transcript: false` shows „Препис није дат у књизи.“ and one with `true` does not.
  - `galleryGroups`:
    - drops a `skip` row;
    - gives an uncaptioned photo the fallback caption;
    - lists two pages for a photo used as one page's hero and in another page's embed;
    - groups part 1 before part 2.
  - `/recnik` keeps word order and links a `vidi`.
  - `/o-knjigama` renders a wikilink from its body.
  - A letopis point with `documents: [defter-1455]` shows „Документ“ linking `/dokumenti/defter-1455`.
  - Unknown slugs call `notFound`.
- [ ] **Step 2: Run** `pnpm test tests/arhiva/pages.test.tsx`. Expected: FAIL.
- [ ] **Step 3: Implement** the pages, `gallery.ts` and `Documents`.
- [ ] **Step 4: Run** the tests and `tsc`. Expected: PASS. (`check:links` may flag hand-written crumbs to routes not yet enabled, as in 5a; Task 7 clears that. Ledger it.)
- [ ] **Step 5: Commit** `feat: /brojevi, /dokumenti, /galerija, /recnik, /o-knjigama`

### Task 4: Content of Бројеви

**Files:**
- Create: `wiki/brojevi/*.md`
- Modify: `wiki/brojevi/popisi.md`

Tables, in `order`; each exists only if a book prints its figures:

| order | slug | title | chart | source |
|---|---|---|---|---|
| 1 | `popisi` | Пописи становништва | line (житељи) | existing rows; add 1945 from Ј2 l.63 |
| 2 | `nacionalni-sastav` | Становништво по националном саставу | bar per census (Срби, Албанци) | К табела 15; Ј2 l.63 for 1945 (441 Срба, 114 Албанаца) |
| 3 | `pol-i-starost-1991` | Становништво према полу и старости 1991. | pyramid if the book gives both sexes, else bar | К табела 16 |
| 4 | `iseljeni` | Исељени Сушичани после Другог светског рата | bar (породице по месту) | К табела 13; Ј1 where it repeats it |
| 5 | `domacinstva-1912` | Српска домаћинства 1912. | none (table) | Ј4 l.265–284, the report of Рајко Вучић |
| 6 | `rodovi-1932` | Родови и број породица 1932. | bar | Ј4 l.292–313 (after Урошевић) |
| 7 | `skolovani` | Сушичани са вишом школом и факултетом | none (counts plus a note) | Ј2 l.497–600 |
| 8 | `domacinstva-1991` | Домаћинства и пољопривреда 1991. | none | К табеле 17–18, only if the OCR is readable in full |

Rules:
- Copy each table exactly, the book's spelling included.
- `total` holds the book's sum row.
- `notes` hold every mismatch or gap: „у књизи нема бројева 11 и 17“; „збир редова је 98, књига наводи 99“; „1991. без Албанаца, који су бојкотовали попис“.
- For `skolovani`, use only the counts the lists support (the last number of each list as printed, and the count of names), and say which.
- People's names in `domacinstva-1912` link nowhere automatically. They are household heads of 1912, and the body says so.

- [ ] **Step 1:** Write the brief (rules above, file format from Task 1, the list of allowed wikilinks, the check commands) and dispatch two writers in parallel: tables 1–4, and tables 5–8. Each writer reads the source pages and copies the figures.
- [ ] **Step 2:** Check every figure by script against the source text: each number in `rows` and `total` must occur in the cited source passage. Fix or explain each miss in the ledger.
- [ ] **Step 3:** Run `pnpm test` and `pnpm check:links`, and look at `/brojevi` in the browser (charts readable, no zero drawn for a missing value).
- [ ] **Step 4:** Commit `content(brojevi): табеле из обе књиге`.

### Task 5: Content of Документи

**Files:**
- Create: `wiki/dokumenti/*.md`

Documents, in `order`; slugs 1–3 are fixed (letopis points name them):

| order | slug | year | image | transcript source |
|---|---|---|---|---|
| 1 | `povelja-1321` | 1315–1321 | `jevtic/4-31`, `jevtic/1-11` | Ј4 l.231–240 (the names the charter gives for Sušica) |
| 2 | `defter-1455` | 1455 | `jevtic/4-32` | Ј4 l.242–250; Ј1 l.219 |
| 3 | `popis-1912` | 1912 | `jevtic/4-33` | Ј4 l.265–290 (Вучић's list) |
| 4 | `zulumi` | 1871–1898 | — | Ј4 l.253–257 (Станковић, „Путне белешке“) |
| 5 | `urosevic-kosovo` | XVIII–XIX век / 1932 | — | Ј4 l.259–262, l.292–313 |
| 6 | `nusic` | (as the book gives) | `jevtic/4-35` | only what the book prints about it |
| 7 | `statisticki-pregled-1945` | 1945 | `jevtic/4-41` | Ј2 l.63 |
| 8 | `uverenje-1945` | 1945 | `jevtic/4-34` | only what the book prints about it |
| 9 | `zapisi-prote-spasica` | (as the book gives) | `jevtic/4-36` … `4-40` | Ј2 Спасић section and Ј4, where they are quoted |
| 10 | `rasformiranje-srz` | (as the book gives) | `jevtic/4-42` | Ј2 „Аграрна реформа и стварање СРЗ“, the liquidation committee |
| 11 | `jedinstvo-1978` | 1978 | `jevtic/4-44` | only what the book prints about it |

Each page has:
- `transcript: true` only when the body holds the book's printed text of the document;
- otherwise the book's sentences about it, quoted.

Links to the letopis point it belongs to (`1321-povelja`, `1455-defter`, `1912-oslobodjenje`, `1948-zadruga` …) and to the personality (`ljudi:josif-spasic`).

- [ ] **Step 1:** Write the brief and dispatch one writer for documents 1–6 and one for 7–11.
- [ ] **Step 2:** Run the quote check (every blockquote verbatim in the book texts). Read the transcripts against the source lines.
- [ ] **Step 3:** Run `pnpm test` and `pnpm check:links`.
- [ ] **Step 4:** Commit `content(dokumenti): прилози из књига`.

### Task 6: Content of Речник and О књигама

**Files:**
- Create: `wiki/recnik.md`, `wiki/o-knjigama.md`

- [ ] **Step 1: Глосар (`wiki/recnik.md`).** Transcribe Krstić's list exactly from `page-107-R.md` and `page-108-L.md`, in the book's order. Mend only obvious OCR breaks and list each one in the ledger. Set `vidi` where a theme, place or act tells the thing (`zivot:svadbe` for „накоњче“, `zivot:kuca` for „орљак“, `atar:pojate` for „појата“ only if the place page is about such stables …). Write a body of one quoted sentence from the book introducing the list, if there is one, plus sources.
- [ ] **Step 2: О књигама (`wiki/o-knjigama.md`), one section per book:**
  - title, author(s), place, publisher, year, editor and reviewers as the colophon gives them;
  - what the book contains (its parts, in the book's words);
  - the authors in two or three sentences, linking `[[ljudi:krsta-krstic|…]]` for Krstić;
  - a quoted passage from each review (Јевтић's three; Крстић's review on `page-002…003`);
  - „Како навести“ with the two citation forms the site itself uses (`Крстић 1998, стр. N`; `Јевтић 2020, део N, <одељак>`).
- [ ] **Step 3:** Run the quote check, `pnpm test` and `pnpm check:links` (it now renders both files).
- [ ] **Step 4:** Commit `content: речник и о књигама`.

### Task 7: Switch on

**Files:**
- Modify:
  - `lib/content/routes.ts` (`/brojevi`, `/dokumenti`, `/galerija`, `/recnik`, `/o-knjigama`; `linkableCollections` gains `dokumenti` and `brojevi`)
  - `next.config.ts` (`/monografija` and `/monografija/:path*` → `/o-knjigama`)
- Test: `tests/content/routes.test.ts`, `tests/redirects.test.ts`

- [ ] **Step 1: Write the failing tests:**
  - the footer lists Људи · Спомен · Бројеви · Документи · Галерија · Речник · О књигама in that order;
  - `linkableCollections()` ends with `dokumenti` and `brojevi`;
  - `/monografija` and `/monografija/x` redirect permanently to `/o-knjigama`;
  - the home counter still shows 575, 757 and 614.
- [ ] **Step 2: Run** the tests. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `pnpm test`, `pnpm check:links` and `tsc`. Expected: clean (0 errors).
- [ ] **Step 5: Commit** `feat: Бројеви, Документи, Галерија, Речник и О књигама у футеру и регистру; /monografija → /o-knjigama`

### Task 8: Close the phase

- [ ] **Step 1:** Run `pnpm build`. Expected: success.
- [ ] **Step 2:** Check in the browser on the dev server, at 375px and 1440px:
  - `/brojevi`: every chart, a table as cards on the phone, a jump link;
  - `/dokumenti` and two documents, one with and one without a transcript;
  - `/galerija`: scroll the whole page on the phone and watch the network (images lazy, total transfer reasonable); open the links of one photo;
  - `/recnik`;
  - `/o-knjigama`;
  - `/monografija` redirects.

  No console errors. Run `inspect.mjs` on each of the six pages; fix every FAIL or ledger why it stands.
- [ ] **Step 3:** Write up:
  - an entry in `docs/CHANGELOG.md`;
  - `docs/BUGS.md` for anything found;
  - the `CLAUDE.md` routing section gains the new routes and the `/brojevi#slug` rule.
- [ ] **Step 4:** Final whole-branch review. Then merge into `main` and deploy, but only on the owner's word.
