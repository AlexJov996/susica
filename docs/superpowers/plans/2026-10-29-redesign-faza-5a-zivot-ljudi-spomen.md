# Faza 5a — Живот, Људи, Спомен: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Three new sections. **Живот** is village life in about twelve themes (`/zivot`, `/zivot/[tema]`). **Људи** gives about ten personalities a page each (`/ljudi`, `/ljudi/[osoba]`). **Спомен** lists the Sušica men and women who were soldiers, prisoners, internees and victims, group by group (`/spomen`); every name leads to the person in a tree where the tree confirms the book. All three switch on in navigation, the footer and the link registry. The five small things left over from phase 4 are fixed on the way.

**Architecture:** All three are wiki collections read at build time through the existing loader (`lib/content/load.ts`), registry, autolink and backlinks (`lib/links/`), and rendered with the existing `Article` template. Three new frontmatter contracts: `Tema`, `Licnost` and `SpomenGrupa`. A spomen group has no page of its own: its href is `/spomen#<slug>`, and its names live in frontmatter. Two registry rules are new:
- A page's frontmatter references to people (`Licnost.person`, `SpomenGrupa.names[].ref`) count as outgoing links, so each person page shows them under „Помиње се у“.
- A personality that names its tree person takes over that person's full-name alias, so „Крста Крстић“ in the text leads to the personality, not to an ambiguity.

There is no database change.

**Tech Stack:** Next.js 15 App Router, gray-matter plus the existing markdown renderer, Tailwind, Vitest.

**Spec:** `docs/superpowers/specs/2026-10-29-susica-redesign-design.md`. Relevant sections:
- §2 goal 5;
- §4.2 `zivot`, `ljudi` and `spomen` frontmatter;
- §4.3 writing rules and lengths (живот ~12 × 300–600 words, људи ~10 × 200–800);
- §4.4 and §4.5 (names that are not in any tree);
- §5 routes, nav and footer;
- §6 linking;
- §6.5 (a spomen name without a link is reported, not an error);
- §9 phase 5.

## Sources

- **Живот:** two sources.
  - Јевтић 2020, part 1, from „Главна сушичка занимања од старина до данас“ to the end (`pdf-extract/jevtic/susica-1.txt` l.512–748). It covers occupations, the vineyard, wattle houses, a hard life, goats and buffaloes, the Andrejević household, food, threshing, husking maize, the quarries, spirituality and tradition, women's dress, and games.
  - Јевтић 2020, part 2 (`susica-2.txt`):
    - Брекче (l.109–175);
    - the road (l.199–227);
    - water (l.228–298 and l.778–823);
    - schooling (l.299–470, without the Спасић passage);
    - the Dom kulture, electricity and telephone (l.612–653).
  - Крстић 1998 (`pdf-extract/text/`):
    - 2.5 the school;
    - 2.7 school feasts;
    - 2.8 cultural and sports life 1918–1941;
    - 2.10 folk and church customs (slava, Christmas, Easter, Прочка, Ђурђевдан, weddings, men's life);
    - 4.2 Sušica 1953–1998;
    - 4.3 the patriarchal household.
  - The old pages `wiki/concepts/{Narodne Proslave i Običaji, Seoske Slave, Osnovna Škola Svete Save, Posleratna Sušica}.md` are a guide only. Their facts must be checked against the books before use.
- **Људи:** candidates and where their text is:
  - прота Јосиф Спасић (Ј2 l.309–370);
  - Крста Крстић (Ј2 l.481–484; Крстић „Реч аутора“; `wiki/entities/Krsta G. Krstić.md`);
  - Марко Андрејевић (Ј2 l.485–496);
  - Трајко Стојановић Косовац (Ј2 l.607–611);
  - др Соња Ракочевић (Ј4 l.730–745);
  - мати Ирина (Ј4, „Сушичка црква претворена у манастир“);
  - Воја Костић and Славиша Јовановић (Ј3, the rebuilding);
  - Предраг Микић, Мирко Данић, Ранко Јевтић (to be found by searching all five Ј files and Крстић).
- **Спомен:**
  - Крстић 1998, PDF pp. 50–52. These hold the lists of the Balkan wars, the First World War, Bulgaria 1916–18, Germany 1943–45, Albania, and prisoners of war in the Second World War, plus 3.3 „Погинули Сушичани“.
  - Јевтић 2020, part 4 „Учесници ратова и заробљеници“ (`susica-4.txt` l.317–463, the same lists in his spelling, plus Андрејевић Боривоје l.463).
  - Јевтић part 2: the killings under occupation (l.51) and „Убиства и киднаповање Срба из Сушице и околине“ (l.688–696; only the people from Sušica).

## Global Constraints

- **Language and sources:**
  - All UI text is Serbian Cyrillic.
  - Every paragraph has a source.
  - Longer passages from the books are quoted (`> … <cite>Јевтић, 2020</cite>`), not retold.
  - Nothing is invented. A theme, a person, a date or a name on a list appears only if a book gives it.
  - Where the two books differ (spelling of a name, a year, the size of a list), the text keeps both and says so („према Крстићу … према Јевтићу …“).
- **When there is no page:**
  - A theme whose sources give fewer than about 300 words is merged into its neighbour.
  - A personality with fewer than about 150 words of their own in the books gets no page.
  - Do not pad to reach twelve or ten. Record the real counts and why.
- **Spomen:**
  - Names keep the book's order and spelling (surname first, as both books print them).
  - A name gets `ref: kuca/slug` only when the tree confirms the book: same house, a fitting birth year, and no second candidate. This is the ruling from phase 4.
  - A name without `ref` links to its house when its surname names exactly one house. Otherwise it stays plain text (spec §4.5).
- **Tone:**
  - The sensitive passages are war deaths, internment, 1999, the kidnapped and the Albanian neighbours. There, quote; do not summarise.
  - No adjectives of our own about perpetrators.
  - Only Sušica people go on the spomen lists. The neighbours from Бадовац and Грачаница in Ј2 l.694–696 stay in the quotation only.
- **Database:** it is shared by prod, preview and local. **No `db push`, no `db:seed`, no schema change.**
- **Reading:** tokens, type and reading rules as before.
  - Text contrast ≥ 4.5:1.
  - Body text 18px on a phone, 19–20px on a desktop.
  - Measure 62–68ch.
  - Tabular figures.
  - Long lists: one column on a phone, two to three on a desktop.
- **Checks after every task:** `pnpm check:links` stays clean (it runs inside `build`), and `pnpm test` and `pnpm exec tsc --noEmit` stay clean. Write the test first (superpowers:test-driven-development).
- **Workflow:**
  - Work on the branch `redesign/faza-5a`.
  - Content is written by subagents with a brief, as in phase 4 (`.superpowers/sdd/<plan>/` for the briefs). Their files are checked by the loader and `check:links` before commit.
  - Production only on the owner's word.

## Review Focus

1. **A personality who is also a tree person** (Крста Крстић, Марко Андрејевић, прота Спасић if he has a tree). In text, „Крста Крстић“ must lead to `/ljudi/krsta-krstic`, not be reported as ambiguous between the personality and the person. The person page must still show the personality under „Помиње се у“. Tested in Task 1.
2. **One man on two lists** (Аксић Данило: Albania and prisoners; Мицић Веселин: Germany and prisoners). His person page lists both groups, and `/spomen` has one anchor per group, never per name. Tested in Task 1 and checked over the real content in Task 5.
3. **Spomen names that do not match cleanly:**
   - spelling differs between the books (Стојиљковић / Стоиљковић, Сарафин / Серафим);
   - the surname names several houses (Крстић, Мицић …);
   - the surname names no house at all (Велић).
   None may produce a wrong link. Each unlinked name is reported by `check:links` as a warning, not an error. Tested in Task 1.
4. **Theme titles that are ordinary words or clash with places and points** („Вода“, „Школа“, „Брекче“, „Кућа“). Autolinking must not turn every „кућа“ into a link, and a new page must not create an ambiguity with an atar place. Expect `autolink: false` on such themes, with titles that do not repeat a place name. Tested in Task 1; `check:links` must show no new ambiguous warnings after Task 3.
5. **A spomen link on a phone.** `/spomen#internirani-nemacka` must land with the group heading visible under the sticky nav (`scroll-margin-top`). The lists must stay readable at 375px. Tested in Task 2, checked in the browser in Task 8.

---

### Task 1: Contracts for themes, personalities and memorial groups

**Files:**
- Modify:
  - `lib/content/types.ts`
  - `lib/content/load.ts`
  - `lib/links/registry.ts`
  - `lib/links/site.ts`
  - `lib/links/backlinks.ts`
  - `lib/links/check.ts`
- Create: `lib/content/spomen.ts`
- Test:
  - `tests/content/zivot-ljudi-spomen.test.ts`
  - `tests/links/registry.test.ts`
  - `tests/links/check.test.ts`

**Interfaces:**
- Produces:
  - `interface Tema extends BasePage { type: "tema"; order: number; autolink?: boolean }`
  - `interface Licnost extends BasePage { type: "licnost"; order: number; role: string; born?: number; died?: number; person?: string }`
    - `role` is a few words, in the book's words.
    - `person` is a `kuca/slug`.
    - This is spec §4.2 `personId`, written the way every other frontmatter names a person (§4.4).
  - `interface SpomenIme { name: string; ref?: string; note?: string }`
  - `interface SpomenGrupa extends BasePage { type: "spomen"; order: number; years: string; names: SpomenIme[] }`
  - Validation in `validate()`:
    - `tema`, `licnost` and `spomen` need a numeric `order`;
    - `licnost` needs `role`;
    - `person` and `ref` must match `^[a-z0-9-]+/[a-z0-9-]+$`;
    - `spomen` needs `years` and a non-empty `names` in which every entry has a `name`.
    - Duplicate `order` inside `zivot`, `ljudi` or `spomen` is an error. This generalises the `crkva` check and drops its `p.order!` (phase-4 minor).
  - `hrefFor("spomen", slug)` → `/spomen#<slug>`. `computeBacklinks` builds its `href` with `hrefFor`, no longer by hand.
  - `frontmatterLinks(page: BasePage): string[]` in `lib/links/site.ts`. It returns `person:<ref>` for `Licnost.person` and for each `SpomenGrupa.names[].ref`. `assembleSite` adds these to `links`.
  - Registry: when a `licnost` page has `person`, that person entity's multi-word aliases (full name, name plus year) are dropped. The first name stays for house-scoped links, and `[[kuca/slug]]` still works. The licnost's own aliases are `[title, ...aliases]` as for any page.
  - `resolveSpomenName(entry: SpomenIme, registry: Registry): { href?: string; via: "person" | "house" | "none" }` in `lib/content/spomen.ts`.
    - With `ref`: the person's href.
    - Else, take the first word of `name` (the surname). If it equals the `title` of exactly one family entity: that house.
    - Otherwise: none.
  - `checkSite`:
    - an unknown `ref` or `person` is an **error**;
    - a spomen name with `via: "none"` is a **warning** („без везе“, spec §6.5).

- [ ] **Step 1: Write the failing tests:**
  - A fixture `zivot/` with two themes loads.
  - A theme without `order` throws with the file name, and two themes with the same `order` throw.
  - A `licnost` without `role` throws, and so does one with `person: "Krstic Krsta"`.
  - A `spomen` group with empty `names`, or with an entry without `name`, throws.
  - `hrefFor("spomen", "internirani-nemacka")` is `/spomen#internirani-nemacka`.
  - With a person `krstic/krsta-1925` (full name „Крста Крстић“) and a licnost `krsta-krstic` with `person: krstic/krsta-1925`:
    - autolink of „Крста Крстић је писао“ links `/ljudi/krsta-krstic` and reports no ambiguity;
    - `site.backlinks.get("person:krstic/krsta-1925")` contains the licnost.
  - Two spomen groups both naming `ref: aksic/danilo`: that person's backlinks hold both, with hrefs `/spomen#…`.
  - `resolveSpomenName`:
    - „Велић Драгутин“ with no Велић house → `none`;
    - „Филић Јован“ with one Филић house → that house;
    - „Крстић Милан“ with two houses titled Крстић → `none`;
    - an entry with `ref` → the person.
  - `checkSite` gives an error for `ref: nema/nikoga` and a warning for a `none` name.
  - A theme „Кућа“ with `autolink: false`: „у кући“ and „Кућа“ in a letopis text are not linked.
- [ ] **Step 2: Run** `pnpm test tests/content/zivot-ljudi-spomen.test.ts tests/links/registry.test.ts tests/links/check.test.ts`. Expected: FAIL (types, rules and functions are missing).
- [ ] **Step 3: Implement** in the files above. `KIND_BY_COLLECTION` already maps `ljudi` → `licnost`. Add `zivot` → `page` and `spomen` → `page` only if needed.
- [ ] **Step 4: Run** the same tests, then `pnpm test`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(zivot, ljudi, spomen): page contracts, frontmatter links, personality takes the full name`

### Task 2: Pages for the three sections

**Files:**
- Create:
  - `app/(novi)/zivot/page.tsx`
  - `app/(novi)/zivot/[tema]/page.tsx`
  - `app/(novi)/ljudi/page.tsx`
  - `app/(novi)/ljudi/[osoba]/page.tsx`
  - `app/(novi)/spomen/page.tsx`
  - `components/spomen/SpomenGroup.tsx`
- Modify: `app/globals.css` (list columns, `scroll-margin-top` on group headings), `scripts/check-links.ts` (`SOURCE_DIRS` gains `components/spomen`)
- Test: `tests/zivot-ljudi-spomen/pages.test.tsx`

**Interfaces:**
- Consumes:
  - from Task 1: `Tema`, `Licnost`, `SpomenGrupa`, `resolveSpomenName`;
  - existing: `Article`, `getSite`, `collectionPages`, `neighbours`, `kudaDalje`, `Breadcrumbs`, `Sources`, `MentionedIn`.
- Produces: `<SpomenGroup group={SpomenGrupa} names={{ name: string; note?: string; href?: string }[]} />`.

Pages:
- **`/zivot`:** heading „Живот“ and one sentence of intro (from the themes' sources, no invention). The themes in `order`, each with title, summary, hero if any, and a link.
- **`/zivot/[tema]`:**
  - `Article` with marker „Живот“;
  - crumbs Сушица › Живот › title;
  - prev/next by `order`.
- **`/ljudi`:** the personalities in `order`. Each shows the name, years (`born–died`, the parts that exist), `role`, summary and a link.
- **`/ljudi/[osoba]`:**
  - `Article` with marker = years, or the role when there are no years;
  - when `person` is set, a line „У стаблу: <Име> — <кућа>“ linking to the person page, placed above the sources through `Article`'s `children` slot;
  - prev/next by `order`.
- **`/spomen`:**
  - heading, and one sentence saying where the lists come from (both books);
  - a short jump list of the groups;
  - then every group in `order`. Each group is an `<section id={slug}>` with an `<h2>` title, `years`, the summary, the body (the book's own sentences about the group, quoted), and the names as an `<ol>` in the book's order. A name is a link when `resolveSpomenName` gives an href; its `note` sits after it in muted text.
  - Sources at the end.
  - No scene and no animation on this page.
- `generateStaticParams` for both `[…]` routes from the collections.

- [ ] **Step 1: Write the failing tests.** Use a fixture site with two themes, two personalities (one with `person`) and two spomen groups.
  - `/zivot` links both themes in order, and a theme page renders crumbs and prev/next.
  - `/ljudi` shows years and role; the personality with `person` links „У стаблу“ to `/loze/<ref>`.
  - `/spomen` has two `section`s with the slug ids, jump links `#<slug>`, `<ol>` names in the given order, a linked name with `ref`, and a plain name without a match.
  - The group heading carries the class that sets `scroll-margin-top`.
  - Unknown slugs call `notFound`.
- [ ] **Step 2: Run** `pnpm test tests/zivot-ljudi-spomen/pages.test.tsx`. Expected: FAIL.
- [ ] **Step 3: Implement** the pages, the component and the CSS. Lists use `columns` (1 / 2 / 3 at the phone / `md` / `lg` breakpoints) with `break-inside: avoid` on items.
- [ ] **Step 4: Run** the tests, then `pnpm exec tsc --noEmit`. Expected: PASS, clean.
- [ ] **Step 5: Commit** `feat: /zivot, /ljudi, /spomen`

### Task 3: Content of Живот

**Files:**
- Create: `wiki/zivot/*.md`

**Interfaces:**
- Consumes: the `Tema` contract (Task 1). Letopis slugs that may be wikilinked: those listed in `wiki/letopis/`. Atar slugs: those in `wiki/atar/`. Church acts: `wiki/crkva/`.

The starting list of themes is below. Merge two when one has under ~300 words of source; never invent a theme. Titles must not repeat an atar place or a letopis title.

| order | slug | title (may be shortened, never invented) | sources |
|---|---|---|---|
| 1 | `zanimanja` | Занимања | Ј1 „Главна сушичка занимања…“, „Сушичко лојзе“; К 4.2 |
| 2 | `kuca` | Кућа | Ј1 „Куће чатмаре“ |
| 3 | `zadruga` | Задруга и стока | Ј1 „Тежак али частан живот“, „Нестанак коза и биволица“, „Породична задруга Андрејевић“; К 4.3 |
| 4 | `jelo` | Јело | Ј1 „Косовска јела, пите и погача“ |
| 5 | `vrsidba` | Жетва и вршидба | Ј1 „Вршидбе…“, „Вршидба са вршилицом“, „Закаснеле жетве…“, „Љушћење клипова…“ |
| 6 | `kamenolomi` | Каменоломи | Ј1 „Сушички каменоломи“; Ј2 „Флотација у Кишници“ if it fits |
| 7 | `slave-i-praznici` | Славе и празници | Ј1 „Духовност и народна традиција“; К 2.10.1–2.10.5 |
| 8 | `svadbe` | Свадбе | К 2.10.6; Ј1 where it speaks of weddings |
| 9 | `nosnja-i-igre` | Ношња и игре | Ј1 „Код женске ношње…“, „Омладинске и дечје игре“; К 2.10.9 |
| 10 | `zborovi-i-sport` | Зборови, игранке и спорт | Ј2 „Брекче – место сеоских зборова…“; К 2.8 |
| 11 | `susna-susica` | Сушна Сушица | Ј2 „Киша око Сушице“, „Како је Сушица добила воду“, „Напокон, Сушица више није жедна“, „Срушен па обновљен велики бунар“ |
| 12 | `skola` | Школа | Ј2 „Образовање и школство у Сушици“ (without Спасић); К 2.5, 2.7 |
| 13 | `put-struja-telefon` | Пут, струја и телефон | Ј2 „Од пољског до асфалтног пута“, „Довођење струје и телефона“, „Почетак преокрета“ (the roads) |
| 14 | `dom-kulture` | Дом културе | Ј2 „Изградња Дома културе, културни и забавни живот“, „Реновирани Дом културе“ |

Where a theme meets a letopis point (`1939-prva-skola`, `1987-voda`, `1998-skola`, `1948-zadruga`, `1964-avion`), it links the point and does not retell it.

- [ ] **Step 1:** Write the brief (rules from Global Constraints, the file format, the table, the list of allowed wikilink slugs, the check command), as in phase 4's `atar-brief.md`. Dispatch writers in parallel on three groups (1–5, 6–9, 10–14). Each file has:
  - `type: tema`, `title`, `slug`, `order`, `summary` (2 sentences);
  - `sources` (part and section, or Крстић book page);
  - `hero` only when a photo in `wiki/photos.md` shows that theme;
  - `autolink: false` where the title is an ordinary word;
  - a body of 300–600 words with quotes, and at least one wikilink.
- [ ] **Step 2:** Read every file against its sources. Check that each quote is verbatim (spot-check two per file in the source text) and that no sentence lacks a source. Fix or cut.
- [ ] **Step 3:** Run `pnpm check:links`. Expected: 0 errors, no new ambiguous warning from a theme title. Then run `pnpm test`.
- [ ] **Step 4:** Commit `content(zivot): теме 1–N` (N = the real count).

### Task 4: Content of Људи

**Files:**
- Create: `wiki/ljudi/*.md`

- [ ] **Step 1:** For each candidate in Sources, collect the sentences the books give about the person, with their locations. Search all five Ј files and Крстић for each name, and for Предраг Микић, Мирко Данић and Ранко Јевтић first find where they appear. Decide page or no page by the ~150-word rule, and write down the list with reasons.
- [ ] **Step 2:** For each page, look the person up in the tree (`SITE_DATA=wiki`, or `/loze/<kuca>`). Set `person: kuca/slug` only when the house, the birth year and the parents fit the book and there is no second candidate. Otherwise leave it out and say so in the ledger.
- [ ] **Step 3:** Write the pages (subagents with a brief, two groups). Each has:
  - `type: licnost`, `order` (by birth year, unknown last), `role` in the book's words, `born` and `died` only as the book gives them;
  - `summary`, `sources`, `hero` if a photo shows the person;
  - a body of 200–800 words, quoting the longer passages.

  Прота Спасић is the longest (Ј2 gives ~2 300 words). Quote his key passages; do not retell the whole chapter.
- [ ] **Step 4:** Read every file against its sources (same check as Task 3 Step 2). Run `pnpm check:links`: 0 errors, and every `person` resolves. Run `pnpm test`.
- [ ] **Step 5:** Commit `content(ljudi): личности`.

### Task 5: Content of Спомен

**Files:**
- Create: `wiki/spomen/*.md`
- Modify: `wiki/letopis/1941-okupacija.md`, `wiki/letopis/1999-rat.md` (wikilinks to the groups)

Groups, in `order`; a group exists only if a book gives its names:

| order | slug | title | sources |
|---|---|---|---|
| 1 | `balkanski-ratovi` | Учесници балканских ратова | К p.50–52 list; Ј4 l.319, l.357–363 |
| 2 | `prvi-svetski-rat` | Учесници Првог светског рата | К; Ј4 l.324, l.365–371 |
| 3 | `internirani-bugarska` | Интернирани у Бугарску 1916–1918. | К; Ј4 l.329, l.373–381 |
| 4 | `zarobljenici-drugi-rat` | Ратни заробљеници у Другом светском рату | К page-050-R; Ј4 l.335, l.449–460 |
| 5 | `internirani-nemacka` | Интернирани у Немачку 1943–1945. | К page-050-R; Ј4 l.342, l.383–397 |
| 6 | `internirani-albanija` | Интернирани на присилан рад у Албанију | К page-050-R; Ј4 l.352, l.441–447 |
| 7 | `ubijeni-1941-1945` | Убијени и погинули 1941–1945. | К 3.3 „Погинули Сушичани“ and page-050-L; Ј2 l.51; Ј4 l.463 |
| 8 | `1999` | Киднаповани 1999. | Ј2 l.688–696 (Sušica people only) |

Rules for the names:
- Where the two lists differ (a name in one book only, a different spelling, Јевтић's Germany „1941–1945“ against Крстић's „1943.–1945.“), Крстић's list is the base. A name only Јевтић gives is added with `note: "само код Јевтића"`. A spelling difference goes in `note` („код Јевтића: Стоиљковић“). The group's body says which years each book gives.
- Groups 7 and 8 carry each person's `note` from the book (place and date of death or disappearance, as the book says it). The body quotes the book's passage. No words of our own about the killers.

- [ ] **Step 1:** Transcribe the lists exactly from both books into the eight files. Write `body` (the book's sentences introducing the list, quoted) and `summary`.
- [ ] **Step 2:** Match each name to the trees under the confirmation rule (Global Constraints). Write `ref` where it holds, and list in the ledger the names left without `ref` and why.
- [ ] **Step 3:** Add wikilinks from `1941-okupacija` (to groups 4–7) and from `1999-rat` (to group 8), in sentences that are already there or in a short sourced sentence.
- [ ] **Step 4:** Run `pnpm check:links`: 0 errors. Every „без везе“ warning must be a name you listed in Step 2. Run `pnpm test`.
- [ ] **Step 5:** Commit `content(spomen): спискови из обе књиге`.

### Task 6: Leftovers from phase 4

**Files:**
- Modify:
  - `wiki/crkva/_crkva.md`
  - `wiki/atar/susicki-potok.md` (only if the ruling says so)
  - `lib/content/load.ts`
  - `lib/links/registry.ts`
  - `lib/atar/places.ts` (new; moved from `app/(novi)/atar/places.ts`)
  - `app/(novi)/page.tsx`
  - `app/(novi)/atar/page.tsx`
  - `components/crkva/FloorPlan.tsx`
- Test:
  - `tests/crkva/pages.test.tsx`
  - `tests/content/atar-crkva.test.ts`
  - `tests/links/registry.test.ts`

- [ ] **Step 1: Write the failing tests:**
  - the floor-plan SVG's `<text>` labels carry `aria-hidden="true"`;
  - a place with `autolink: "no"` (a string) fails validation with the file name;
  - `mapPlaces` imports from `@/lib/atar/places`.

  (The duplicate-order check without `!` is covered by Task 1.)
- [ ] **Step 2: Run** the tests. Expected: FAIL.
- [ ] **Step 3: Implement:**
  - `aria-hidden` on the labels;
  - `autolink` type check in `validate()` for every type;
  - move `mapPlaces` to `lib/atar/places.ts` and update both imports.
- [ ] **Step 4: Content rulings, each with its sentence from the book in the ledger:**
  - **Pilasters:** read the six acts and point `pilastri` at the act that tells the dome pilasters (the review said act 1, the 1991 excavation). Keep act 5 only if the acts say the pilasters were built in the rebuilding.
  - **Шашковачки поток:** Јевтић (part 1, l.491) writes „Шашковачки или Сушички поток“, one stream under two names. Keep the alias unless Крстић's sentences make them two streams. In that case drop it and put „Шашковачки поток“ in `names` of `_atar.md` with its sentence.
- [ ] **Step 5: Run** `pnpm test`, `pnpm check:links` and `tsc`. Expected: clean.
- [ ] **Step 6: Commit** `fix: leftovers from phase 4 (floor-plan labels, autolink type, mapPlaces in lib, pilasters, Шашковачки поток)`

### Task 7: Switch on

**Files:**
- Modify: `lib/content/routes.ts` (`/zivot`, `/ljudi`, `/spomen`)
- Test:
  - `tests/content/routes.test.ts`
  - `tests/layout/nav.test.tsx` (or the existing nav test)

- [ ] **Step 1: Write the failing tests:**
  - `linkableCollections()` includes `zivot`, `ljudi` and `spomen`;
  - the nav lists Летопис · Лозе · Атар · Црква · Живот in that order;
  - the footer lists Људи and Спомен but not Бројеви, Документи, Галерија, Речник or О књигама.
- [ ] **Step 2: Run** the tests. Expected: FAIL.
- [ ] **Step 3: Implement** by adding the three routes. Nav and footer already filter by `isEnabled`.
- [ ] **Step 4: Run** `pnpm test`, `pnpm check:links` and `tsc`. Expected: clean. The real content is now linked from letopis, atar and crkva text, and from person pages through backlinks.
- [ ] **Step 5: Commit** `feat: Живот, Људи и Спомен у навигацији и регистру`

### Task 8: Close the phase

- [ ] **Step 1:** Run `pnpm build` locally. Expected: success (it runs `check-links`).
- [ ] **Step 2:** Check in the browser on the dev server with `SITE_ACCESS_DISABLED=1`; drop `SITE_DATA: "wiki"` from `.claude/launch.json` now that the database works.
  - Desktop and 375px:
    - `/zivot` and two themes;
    - `/ljudi`, Спасић and one personality with a tree link;
    - `/spomen`, including a jump `#internirani-nemacka` under the nav;
    - one person page that shows a spomen group and a personality under „Помиње се у“.
  - No console errors.
  - Run `node .agents/skills/design-taste-frontend/scripts/inspect.mjs` on `/zivot`, one theme, `/ljudi`, one personality and `/spomen`. Expected: 0 FAIL.
- [ ] **Step 3:** Write up:
  - an entry in `docs/CHANGELOG.md`;
  - `docs/BUGS.md` for anything found;
  - the `CLAUDE.md` routing section gains the five routes and the spomen anchor rule.

  Also commit the owner's pending `.gitignore` change (`knjige/Susica.pdf`) in its own commit.
- [ ] **Step 4:** Final whole-branch review. Then merge into `main` and deploy to production, but only on the owner's word (spec §5: phases 4–5 ship as they finish).
