# Стабла: поновно читање из књиге — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every one of the 35 family trees in Krstić's book is re-read from the scanned PDF (drawing for structure, prose for data), written to `wiki/families/*.md` in the parser's format, proven by a count gate, checked by the owner, and only then seeded into the shared database.

**Architecture:** A small deterministic tool turns PDF pages into upright, overlapping crops per tree. A reading agent per house (the implementer reads house 16 first as the pilot) writes the wiki file and a reconciliation report. `scripts/check-families.ts` is the gate: parse every file, compare counts with the numbers declared in frontmatter, reject merged spouse names, and keep house slugs stable. The site needs one small change: a „Белешка“ row on the person page.

**Tech Stack:** `pdftoppm` + `sips` (macOS) for images, tsx scripts, Vitest, existing parser `lib/parser/parseFamily.ts`, Prisma seed.

**Spec:** `docs/superpowers/specs/2026-10-29-stabla-ponovno-citanje-design.md`

## Global Constraints

- Never run `pnpm db:seed` or `prisma db push` before Task 7; the database is shared with the live site.
- Nothing invented: every name, year and note comes from the drawing or the prose; disagreements go to „Напомене о читању“, not into a guess.
- House slugs in `wiki/families/` file names → `parseFamilyMarkdown().slug` must stay exactly as listed in `scripts/trees-table.ts` (links from Летопис and redirects depend on them).
- Bullet format the parser accepts: `- **Име** (надимак) (ГГГГ–ГГГГ) × Супружник (ГГГГ–ГГГГ) — белешка`, `⚔️` marks a casualty; indentation two spaces per generation.
- All content Serbian Cyrillic, names as the book prints them (ordinary capitalisation in the file).
- Every task: test first, `pnpm exec tsc --noEmit` clean, `pnpm test` green.

## Review Focus

1. **A house whose drawing and prose disagree on a child** (e.g. 18: the prose lists Василије's six children, the drawing may not): the file follows the rule in spec §4.3 and the disagreement is in „Напомене о читању“, not silently resolved. Checked by the final reviewer on 3 random houses.
2. **Spouse printed small inside the box** („РАДИВОЈЕ Милија“): must become `Радивоје × Милија`, never the name „Радивоје Милија“. Gate in Task 2.
3. **Unnamed children** („четири ћерке чија имена нису дата“): no person rows; a note on the parent. Gate in Task 2 counts only named people.
4. **Slug drift**: a re-titled file that changes `/loze/<kuca>`; Task 2 gate compares with the table; Task 7 `check:links` catches person wikilinks in Летопис whose slug changed.
5. **The biggest tree (12, Мицић, 164 people)**: crops must cover the whole drawing with overlap; the agent's report must list every generation's count. Task 1 grid is 3×3 for pages with three tree pages.

---

### Task 1: Tree table and crop tool

**Files:**
- Create: `scripts/trees-table.ts`, `scripts/tree-crops.ts`
- Test: `tests/trees/table.test.ts`

**Interfaces:**
- Produces: `TREES: { n: number; file: string; slug: string; pages: number[]; grid?: [cols, rows] }[]` (35 rows: tree number, wiki file basename without `.md`, slug as the current parser yields, PDF pages the drawing and its prose sit on). Rows for 19, 26, 30, 31 and 11 are filled after looking at the pages (today's files lack a number: Вељић-Младен, Милатовић, Велић, Денић-Милана; 11's OCR caption says „Јосифовић“ but the file is „Андрејевић“ — read the page and record the truth, also whether a „Стојиљковић“ tree exists on page 102).
- `pnpm tree:crops <n>` writes `pdf-extract/trees/<n>/page-<p>.png` (upright, 250 dpi), `tree-<p>-r<row>c<col>.png` (grid crops with 12% overlap) and `prose-<p>-<top|bottom>.png`; prints the paths.
- `pnpm tree:preview <n>` (`scripts/tree-preview.ts`, `lib/parser/previewFamily.ts`): parses the house's wiki file and writes `pdf-extract/trees/<n>/preview.html`, a plain nested list (name, years, × spouse, note, ⚔️) the owner can open without a database. Test: `previewFamily(parsed)` renders one `<li>` per person, nested by parent, with the note text.

- [ ] **Step 1: Write the failing test** — `TREES` has 35 rows with unique `n` 1..35 and unique slugs; every `pages` entry is within 74..105; every `file` exists in `wiki/families/` or is listed in a `NEW` set; `slug` of each existing file equals `parseFamilyMarkdown(file, contents).slug`.
- [ ] **Step 2: Run** `pnpm test tests/trees/table.test.ts` — Expected: FAIL, module not found.
- [ ] **Step 3: Implement** the table (look at pages 82, 94, 100, 102, 103 upright to settle the unknown rows) and the crop tool (`pdftoppm -r 250 -png -f p -l p`, `sips -r 270`, `sips -c h w --cropOffset y x`).
- [ ] **Step 4: Run** the test — Expected: PASS. Run `pnpm tree:crops 16` and look at every crop: names legible, the whole drawing covered. Commit the crops? No: `pdf-extract/` is gitignored.
- [ ] **Step 5: Commit** `feat(stabla): tree table and crop tool`

### Task 2: The count gate

**Files:**
- Create: `scripts/check-families.ts`, `lib/parser/checkFamily.ts`
- Modify: `package.json` (`check:families`), `vitest.config.ts` if needed
- Test: `tests/trees/check.test.ts`

**Interfaces:**
- Produces: `checkFamily(parsed: ParsedFamily, data: Frontmatter, row: TreeRow): string[]` — errors: bullets ≠ `peopleInDrawing` unless „Напомене о читању“ declares the difference as `+N`/`-N` lines (`- +1 Василије: у прози, не у цртежу`); a name with two capitalised words and no `×` (merged spouse) unless the whole house uses double names (Albanian houses); empty names; a year outside 1800–2005; slug ≠ `row.slug`; `peopleInText` missing. `checkAll()` runs over every file in the table and prints `house: ok (N)` or the errors; exits 1 on any error. Files not yet re-read (no `reread:` in frontmatter) are skipped with a note, so the gate can run from the first house.

- [ ] **Step 0: Parser fixes, test first** (`tests/parser/parseFamily.test.ts`, `lib/parser/parseFamily.ts`): `- **Срђан** (1962–) × Верица (1971–) — дипл. инжењер електронике` yields `spouseName: "Верица"`, `spouseBirth: 1971`, `notes: "дипл. инжењер електронике"` (today the note is lost into the spouse); `## Опис` whose text contains a Latin „Z“ is read to the end (the regex uses `$` not `\Z`). RED, then GREEN.
- [ ] **Step 1: Write the failing tests** — fixtures: a correct file passes; `- **Радивоје Милија**` fails with „spouse merged“; count 12 vs `peopleInDrawing: 13` fails; the same with a `- +1 …` note passes; a changed slug fails; `-1 нечитко: …` counts as a declared difference.
- [ ] **Step 2: Run** — Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `pnpm test`, `pnpm check:families` — Expected: PASS; all 35 skipped as „not re-read yet“.
- [ ] **Step 5: Commit** `feat(stabla): count gate for family files`

### Task 3: The pilot — house 16, Јовановић и Столић

**Files:**
- Modify: `wiki/families/Јовановић и Столић.md`
- Create: `docs/superpowers/stabla-uputstvo.md` (the reading brief the agents will get; written from what the pilot teaches)

The implementer reads tree 16 themselves from `pdf-extract/trees/16/` crops: structure from the drawing, data from the prose (image first, OCR `pdf-extract/text/page-090-R.md`, `page-091-{L,R}.md` as help). Writes the file per spec §4.2–4.3, including `peopleInDrawing`, `peopleInText`, `reread`, `## Опис` (prose verbatim), the tree, `## Напомене о читању`.

- [ ] **Step 1:** `pnpm tree:crops 16`; read every crop; write the file.
- [ ] **Step 2: Run** `pnpm check:families` — Expected: `jovanovic-i-stolic: ok (N)`; `pnpm test` green.
- [ ] **Step 3:** Self-check: Велимир (1918–1987) × Десанка (1916–1990) with children Владимир, Богдан, Витомир, Срђан, Гордана, Лепосава; Срђан (1962) × Верица (1971) with Александар (1996). Count every generation against the drawing.
- [ ] **Step 4:** Write `docs/superpowers/stabla-uputstvo.md`: the exact brief for a reading agent (inputs, rules from spec §4.3, output format, the report table: generation → boxes in drawing / names in prose / bullets), with the pilot file as the example.
- [ ] **Step 5: Commit** `content(stabla): house 16 re-read from the book; reading brief` — **then stop and hand the file to the owner** (this is the one approved pause: spec §5.5). Continue to Task 4 only after the owner confirms house 16 or after fixing what they report.

### Task 4: Reading the other 34 houses

**Files:**
- Modify: every other `wiki/families/*.md` in the table; create files for new rows.

Dispatch reading agents (most capable model, vision) with `docs/superpowers/stabla-uputstvo.md`, the crops for their house, the OCR text, and the existing file for frontmatter only. Four at a time; the implementer runs `pnpm check:families` after each batch and reads two random branches per house against the crops (spec §5.4). A house that fails the gate or the sample goes back to its agent once with the finding; a second failure the implementer fixes by hand.

- [ ] **Step 1:** `pnpm tree:crops` for all 35.
- [ ] **Step 2:** Batches of four, in table order, house 12 (Мицић) alone in its batch with a 3×3 grid.
- [ ] **Step 3: Run** `pnpm check:families` after every batch — Expected: every finished house `ok`.
- [ ] **Step 4:** Ledger line per house: `House N: ok (bullets B, drawing D, text T), sample ok|fixed: …`.
- [ ] **Step 5: Commit** after each batch: `content(stabla): houses N–M re-read from the book`

### Task 5: Owner check of two more houses

- [ ] **Step 1:** Report to the owner: all 35 done, counts table, the list of every „Напомене о читању“ entry. Ask which two houses they want to check (spec §5.5). Stop until they answer.
- [ ] **Step 2:** Fix what they report, re-run the gate, commit `content(stabla): owner corrections`.

### Task 6: Person page shows the note

**Files:**
- Modify: `lib/tree/types.ts`, `lib/data/houses.ts` (select `notes`), `components/tree/PersonFacts.tsx`
- Test: `tests/tree/person-facts.test.tsx`

- [ ] **Step 1: Write the failing test** — a view with `person.notes = "рудар, исељен у Београд"` renders a „Белешка“ row with that text; a view without notes has no such row.
- [ ] **Step 2: Run** — Expected: FAIL.
- [ ] **Step 3: Implement** (`notes: string | null` on `HousePerson`, selected in `loadHouses`, row after „Страдање“).
- [ ] **Step 4: Run** `pnpm test`, `tsc` — Expected: PASS.
- [ ] **Step 5: Commit** `feat(loze): person page shows the book's note`

### Task 7: Backup, seed, and the site on the new data

**Files:**
- Create: `scripts/export-families.ts`, `lib/data/export.ts`
- Modify: `package.json` (`db:export`), `wiki/letopis/*.md` only where a person wikilink's slug changed, `docs/CHANGELOG.md`, `docs/BUGS.md`, `CLAUDE.md` (data pipeline paragraph: how trees were re-read, the gate, the backup)
- Test: `tests/trees/export.test.ts`

**Interfaces:**
- Produces: `serializeFamilies(families: FamilyWithPeople[]): string` — stable JSON (sorted keys, people in generation/siblingOrder) so two exports of the same data are byte-identical; `pnpm db:export` writes `pdf-extract/db-backup-<YYYY-MM-DD>.json`.

- [ ] **Step 1: Write the failing test** — two calls with the same input (in different array order) give identical output; the output parses back to the same number of people.
- [ ] **Step 2: Run** — Expected: FAIL.
- [ ] **Step 3: Implement**; run `pnpm db:export` (read only) — Expected: a file with 36 families and 1299 people.
- [ ] **Step 4:** `pnpm db:seed` once (this is the destructive step; the backup from Step 3 exists). Expected: the seed log reports 35 houses and the sum of `peopleInDrawing` (± notes).
- [ ] **Step 5: Run** `pnpm check:links`, `pnpm build` — Expected: PASS. If `check:links` reports a person wikilink in Летопис that no longer resolves, fix the wikilink to the new slug (the person is the same, the slug changed) and re-run.
- [ ] **Step 6:** Open `/loze/jovanovic-i-stolic`, `/loze/jovanovic-i-stolic/srdjan` and two other houses in the browser; the inspector on one house page; docs updated.
- [ ] **Step 7: Commit** `chore(stabla): seed the re-read trees; docs`; push; preview deploy.
