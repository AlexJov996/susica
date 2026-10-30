# Админ, фаза 6d — стабла: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Admins edit a house's family tree and its description as a draft; the site reads the trees from `wiki/families` in production, so an approved tree edit is a wiki commit like any other.

**Architecture:** `lib/data/source.ts` reads the family files through `wikiFs` (overlay-aware, memoised per overlay), with no database branch. `lib/admin/tree.ts` turns a family file into a description (blocks) and a flat list of people with depth, and writes them back, keeping every untouched line byte for byte. A client tree editor works on that flat list with pure operations (`lib/admin/treeOps.ts`). Save, preview, request and approval reuse the 6a flow; approval also runs the family count gate, and the review screen lists people added, removed or changed and addresses that disappear.

**Tech Stack:** Next.js 15 App Router, React 19, Vitest (+ happy-dom for components), `diff` (already a dependency), gray-matter / yaml.

**Spec:** `docs/superpowers/specs/2026-10-30-admin-panel-design.md` (§5.8 Family trees, §5.3, §6 screen 4, §7 phase 6d)

## Global Constraints

- All UI text is Serbian Cyrillic; never romanize.
- An untouched file saves to the same bytes (anti-goal: "an editor that silently rewrites what it did not touch").
- Never read `wiki/` with `fs` directly in a loader: through `lib/content/wikiFs.ts`.
- House slugs (`/loze/<slug>`) never change; a family file's name is not editable; new family files are not created.
- The admin never sees Markdown, YAML, `**`, `×` or `⚔️`.
- No `db push`, seed or tests against the shared production database. The Family/Person tables stay in `prisma/schema.prisma` (dropping them would need `--accept-data-loss`).
- Production deploys and merges only on the owner's word.

## Review Focus

1. A person whose name, nickname, spouse or note holds a character the bullet syntax uses (`(`, `)`, `×`, `—`, `→`, `--`, `*`, `__`, `⚔`, a 4-digit number in the nickname, a note starting with `-`) — the save must refuse with a Serbian message, never write a line that reads back as someone else. (Task 2: round-trip guard test.)
2. A renamed person whose old address is named elsewhere (`[[kuca/slug|…]]`, a spomen `ref`, a `ljudi` `person:`) — approval must list the dead link. (Task 5 test.)
3. An admin who adds or removes people — `pnpm check:families` and the approval gate must still pass, without the admin touching counts. (Task 2 test.)
4. A preview or approval check while another request reads the published trees — the draft must not leak into other requests, and stale cached trees must not hide the draft. (Task 1 test.)
5. A person born after 2005 (the authors add grandchildren) — must be accepted. (Task 2 test.)

---

### Task 1: The site reads the trees from the wiki, through the overlay

**Files:**
- Modify: `lib/content/wikiFs.ts` (add `perOverlay`)
- Modify: `lib/data/source.ts`, `lib/data/people.ts`, `lib/data/houses.ts`
- Modify: `tests/data/wiki-source.test.ts`
- Create: `scripts/compare-families.ts` (one-off, read-only check; deleted at the end of the task)

**Interfaces:**
- Produces: `perOverlay<T>(load: () => Promise<T>): () => Promise<T>` — memoised per request for the disk (React `cache`), and per overlay files-map (WeakMap) when a draft overlays files.
- Produces: `familiesFromWiki(root?: string): Promise<FamilyRow[]>` (now async, reads through `readWikiFile`/`listWikiDir`); `loadFamilyRows`, `loadPeopleIndex`, `loadHouses` wrapped in `perOverlay`; `loadHouse(slug)` a plain async find over `loadHouses()`.

- [ ] **Step 1: Write the failing tests** in `tests/data/wiki-source.test.ts`: drop every `vi.stubEnv("SITE_DATA", …)`; add
  - `test("the houses come from the wiki without SITE_DATA")` — `loadHouses()` has 35 houses and 1654 people with `SITE_DATA` unset.
  - `test("a draft of a family file changes the houses inside withOverlay only")` — take `wiki/families/Крстић.md`, replace the first `**Милутин**` with `**Милутинко**`; inside `withOverlay(new Map([[path, text]]), …)` `loadHouses()` finds a person named `Милутинко` and `loadPeopleIndex()` has a slug starting `milutinko`; right after, outside, `loadHouses()` has none.
- [ ] **Step 2: Run** `pnpm vitest run tests/data/wiki-source.test.ts` — Expected: FAIL (the database branch is taken without `SITE_DATA`, and the overlay is not seen).
- [ ] **Step 3: Implement.** `perOverlay` in `wikiFs.ts`: when `(await current()).files.size === 0` call a React-`cache`d `load`, else memoise in a `WeakMap<Overlay, Promise<T>>`. `familiesFromWiki` keeps its current shape and order but reads with `listWikiDir`/`readWikiFile`. Remove the `prisma` import and branch from `source.ts`.
- [ ] **Step 4: Run** the same tests, then `pnpm test` — Expected: PASS, whole suite green.
- [ ] **Step 5: Production data check (read-only).** With the production `.env`, run `pnpm db:export` (writes the JSON backup to `pdf-extract/`), then `tsx scripts/compare-families.ts <export.json>`: for every house, compare surname, branch, clan, description and the ordered list of (name, nickname, years, spouse, spouse years, casualty, notes, parent's index). Expected: `0 differences`. Any difference stops the task: report it to the owner before production switches (the live site would change). Delete the script afterwards.
- [ ] **Step 6: Commit** `feat(trees): the site reads the trees from the wiki, drafts included`.

### Task 2: A family file as description + people, written back exactly

**Files:**
- Create: `lib/admin/tree.ts`
- Modify: `lib/parser/checkFamily.ts` (`peopleByAdmins`, year ceiling)
- Test: `tests/admin/tree.test.ts`, `tests/trees/check.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export type Block = { kind: "p" | "h"; text: string };
  export type TreePerson = {
    key: string; depth: number; name: string; nickname: string; birth: number | null; death: number | null;
    spouse: string; spouseBirth: number | null; spouseDeath: number | null; fallen: boolean; note: string;
    /** the file's own line, kept when the person is unchanged */ line?: string;
  };
  export function readHouse(raw: string): { description: Block[]; people: TreePerson[] };
  export function writeHouse(raw: string, edit: { description: Block[]; people: TreePerson[] }): string;
  export function personLine(p: TreePerson): string;          // "  - **Име (Надимак)** (1900–1950) × Супруга (1905–) ⚔️ — белешка"
  export function treeErrors(people: TreePerson[]): string[]; // Serbian; empty when the list can be written
  ```
- `key` is `p<index>` for people read from the file; the editor gives new people `n<counter>`.

- [ ] **Step 1: Write the failing tests** (`tests/admin/tree.test.ts`):
  - `every family file reads and writes back to the same bytes` — for all 35 files, `writeHouse(raw, readHouse(raw)) === raw`.
  - `every person written fresh reads back the same` — for every person of every file, `parseFamilyMarkdown` of a one-bullet tree made with `personLine({...p, line: undefined})` gives the same name, nickname, years, spouse, spouse years, casualty and note.
  - `a changed person gets a new line and the others keep theirs` — change one person's death year in `Крстић.md`; the diff of the two files is exactly that one line.
  - `a new child is written under its parent` — insert a person after a parent with depth+1; `parseFamilyMarkdown` of the result has them with that parent.
  - `a description edit changes only the Опис section` — change one paragraph; tree bullets and „Напомене о читању“ unchanged.
  - `names that the tree syntax cannot hold are refused` — `treeErrors` is non-empty for name `Петар (Пера)`, spouse `А × Б`, note `-почиње цртом`, nickname `1941`, name `**Јован**`, an empty name, a first person with depth 1, a depth jump of 2, birth 3020. Message names the person: `„Петар (Пера)“: …`.
  - `a grandchild born in 2019 is accepted` — `treeErrors` empty.
  In `tests/trees/check.test.ts`: `a file with peopleByAdmins passes the count gate with that many more people` and `a year after 2005 but not in the future passes`.
- [ ] **Step 2: Run** `pnpm vitest run tests/admin/tree.test.ts tests/trees/check.test.ts` — Expected: FAIL (module missing).
- [ ] **Step 3: Implement.**
  - `readHouse`: the bullets of the tree heading via the same rules as `parseFamily` (heading priority, 2-space depth), each with its `line`; the „## Опис“ section split on blank lines into blocks (`### ` → `h`).
  - `writeHouse`: a person whose fields equal what its `line` parses to keeps `line` re-indented to its depth; others get `personLine`. Replace only the bullet lines. Rewrite the Опис section only when its blocks differ from the file's. When the person count differs from `peopleInDrawing + declaredDifference`, set frontmatter `peopleByAdmins: <difference>` (a line of its own before the closing `---`), remove it when the difference is 0. Throw `Error(treeErrors(...).join(" "))` when the list cannot be written.
  - `treeErrors` decides by round trip: a person whose `personLine` does not parse back to its own fields is refused („садржи знак који стабло не може да сачува: …“), plus structure (first depth 0, no jump > 1), required name, years 1500 … current year.
  - `checkFamily`: expected count adds `data.peopleByAdmins` when it is a number; `YEAR_MAX` = the current year.
- [ ] **Step 4: Run** the tests, then `pnpm test` — Expected: PASS.
- [ ] **Step 5: Commit** `feat(admin): family files read and written as description and people`.

### Task 3: Tree operations

**Files:**
- Create: `lib/admin/treeOps.ts`
- Test: `tests/admin/treeOps.test.ts`

**Interfaces:**
- Consumes: `TreePerson` (Task 2).
- Produces (all pure, return a new list; `i` is an index into the flat list; a person moves with everyone under them):
  `subtreeEnd(list, i): number`, `addChild(list, i, person): TreePerson[]` (last child), `addRoot(list, person)`, `moveUp(list, i)`, `moveDown(list, i)` (swap with the neighbouring sibling's subtree; no-op at the end), `indent(list, i)` (becomes the last child of the previous sibling; no-op without one), `outdent(list, i)` (moves, with its subtree, to directly after its parent's whole subtree at the parent's depth: the next sibling of its parent; no-op at depth 0), `remove(list, i)` (the person and their subtree), `parentOf(list, i): number | null`.

- [ ] **Step 1: Write the failing tests** with a five-person fixture (A; A>B; B>C; A>D; E): addChild(B) puts the child after C at depth 2; moveDown(B) gives A, D, B, C, E; moveUp(0) is unchanged; indent(D) makes D a child of B after C; outdent(C) puts C after B's subtree at depth 1; remove(B) removes B and C; each result read through `parseFamilyMarkdown` (via `writeHouse` on a fixture file) gives the expected parents.
- [ ] **Step 2: Run** `pnpm vitest run tests/admin/treeOps.test.ts` — Expected: FAIL.
- [ ] **Step 3: Implement** the functions.
- [ ] **Step 4: Run** — Expected: PASS.
- [ ] **Step 5: Commit** `feat(admin): tree operations`.

### Task 4: Families are editable files; saving a tree draft

**Files:**
- Modify: `lib/admin/file.ts` (`EDITABLE` + NFC), `lib/admin/pages.ts` (section „Стабла“, `hrefForPath`), `lib/admin/publish.ts` (`validateDraft` runs `checkFamily` for family files)
- Modify: `app/admin/actions.ts` (shared save core; `saveTreeAction`)
- Test: `tests/admin/tree-flow.test.ts`

**Interfaces:**
- Consumes: `readHouse`, `writeHouse`, `treeErrors` (Task 2); `TREES` from `scripts/trees-table.ts`; `checkFamily`.
- Produces: `saveTreeAction(path: string, edit: { description: string /* JSON Block[] */; people: string /* JSON TreePerson[] */ }): Promise<Result>`; `EDITABLE("wiki/families/Крстић.md") === true`, `EDITABLE("wiki/families/_index.md") === false`, `EDITABLE(p)` false when `p !== p.normalize("NFC")`; `hrefForPath(familyPath, text)` → `/loze/<slugify(file name)>`; `editableFiles()` lists the 35 houses under section „Стабла“ with the frontmatter title.
- Ruling to carry: `saveDraftAction` and `saveTreeAction` share one core `saveEdited(path, make: (base: string) => string)` holding the actor, lock, stale-rebase, unsafe-markup and `keep` logic exactly as now; `saveDraftAction`'s behaviour does not change (its tests stay green).

- [ ] **Step 1: Write the failing tests** (`tests/admin/tree-flow.test.ts`, `SITE_DATA` not set):
  - `a renamed person named elsewhere is a dead link at approval` — find a person of any house whose address appears as `[[kuca/slug` in another wiki file; rename them via `readHouse`/`writeHouse`; `validateDraft` errors mention that address.
  - `a new child passes approval and the count gate` — add a child in `Крстић.md`; `validateDraft` returns `[]`; `checkFamily` of the result is `ok`.
  - `removing a person a „+“ note names is refused at approval` — remove the first person named by `declaredAdditions` in a file that has one; the errors name them.
  - `family files are listed and lead to their house` — the `EDITABLE`/`hrefForPath`/`editableFiles` expectations above.
- [ ] **Step 2: Run** `pnpm vitest run tests/admin/tree-flow.test.ts` — Expected: FAIL.
- [ ] **Step 3: Implement**; `validateDraft` appends `checkFamily` errors (prefixed with the house title) for `wiki/families/` paths, matching the row by file name in `TREES`.
- [ ] **Step 4: Run** the tests, then `pnpm test` — Expected: PASS.
- [ ] **Step 5: Commit** `feat(admin): family files are drafts like pages`.

### Task 5: The tree editor

**Files:**
- Create: `components/admin/TreeForm.tsx`, `components/admin/TreeEditor.tsx`, `components/admin/DescriptionEditor.tsx`, `components/admin/useDraftFlow.ts`, `app/admin/stabla/page.tsx`
- Modify: `components/admin/PageForm.tsx` (uses `useDraftFlow`), `app/admin/strane/[...path]/page.tsx` (family path → `TreeForm`), `app/admin/strane/page.tsx` (without „Стабла“), `components/admin/AdminBar.tsx` (link „Стабла“), `app/admin/admin.css`
- Test: `tests/admin/tree-editor.test.tsx`

**Interfaces:**
- Consumes: Task 2 types, Task 3 operations, `saveTreeAction`, `submitDraftAction`, `discardDraftAction`.
- Produces: `useDraftFlow({ save: () => Promise<Result>, initialId?: string })` → `{ draftId, result, pending, dirty, setDirty, onSave, onPreview, onSubmit, onDiscard }` (the code now inside `PageForm`, moved verbatim); `<TreeForm path description people draftId />`.
- UI (decided): the description as blocks — a textarea per paragraph and an input per subheading („Наслов дела“), with add / remove / move. The tree as an indented list, one row per person: name with years and spouse in plain words, and buttons ↑ ↓ ← → „+ дете“ „Уклони“ (confirm, with the count of people under them). Clicking a row opens its form: Име, Надимак, Рођен(а), Умро/ла, Супружник, Супружник рођен(а), Супружник умро/ла, „Погинуо/ла у рату“, Белешка. A name filter above the list marks matching rows. `treeErrors` messages are shown above the save buttons before saving.

- [ ] **Step 1: Write the failing tests** (happy-dom): rendering `TreeEditor` with three people shows three rows in order; clicking „+ дете“ on the first and typing a name gives an `onChange` list with the new person at depth 1 after the first person's subtree; ↓ on the first root moves its subtree; the „Погинуо/ла у рату“ checkbox sets `fallen`; `DescriptionEditor` editing a paragraph emits blocks with only that text changed.
- [ ] **Step 2: Run** `pnpm vitest run tests/admin/tree-editor.test.tsx` — Expected: FAIL.
- [ ] **Step 3: Implement** the components, the routes and the bar link.
- [ ] **Step 4: Run** the tests, `pnpm test`, `pnpm exec tsc --noEmit` — Expected: PASS, no errors.
- [ ] **Step 5: Commit** `feat(admin): tree editor`.

### Task 6: The owner sees what changed in a tree

**Files:**
- Modify: `lib/admin/diff.ts` (`treeChanges`), `app/admin/zahtevi/[id]/page.tsx`
- Test: `tests/admin/diff.test.ts`

**Interfaces:**
- Produces: `treeChanges(before: string, after: string): { added: string[]; removed: string[]; changed: { before: string; after: string }[]; gone: string[] }` — lines are plain words with the parent's name („Милутин, син Јована: 1934–2001, супруга Даница (1938–)“); `changed` pairs a removed and an added line at the same place in an array diff (`diffArrays` of `[depth, parentName, name]` keys, then field comparison); `gone` are `/loze/<house>/<slug>` addresses in the people index before and not after.
- On a family request the page shows „Стабло“ (added / removed / changed, then „Ове адресе више неће постојати“ with `gone`) and the description diff in place of the body diff.

- [ ] **Step 1: Write the failing tests**: a death-year change is one `changed` pair and no added/removed; an added child is one `added` naming the parent; a renamed person yields one `gone` address; an unchanged file yields four empty lists.
- [ ] **Step 2: Run** `pnpm vitest run tests/admin/diff.test.ts` — Expected: FAIL.
- [ ] **Step 3: Implement** and wire into the request page.
- [ ] **Step 4: Run** tests, `pnpm test`, `tsc` — Expected: PASS.
- [ ] **Step 5: Commit** `feat(admin): the owner sees tree changes`.

### Task 7: Docs, retiring the seed, the browser pass

**Files:**
- Modify: `CLAUDE.md`, `docs/CHANGELOG.md`, `package.json` (remove `db:seed`), `.claude/launch.json` (drop `SITE_DATA=wiki`)
- Delete: `prisma/seed.ts`

- [ ] **Step 1:** CLAUDE.md: the data pipeline reads `wiki/families` at request/build time (no seed); the admin section gains „Стабла (6d)“ (`lib/admin/tree.ts`, `peopleByAdmins`, renames change addresses). CHANGELOG entry.
- [ ] **Step 2:** `pnpm test`, `pnpm exec tsc --noEmit`, `pnpm check:links`, `pnpm check:families` — Expected: all pass.
- [ ] **Step 3: Browser pass** on the `susica-admin-dev` configuration (Neon dev branch): open „Стабла“, a house, change a year, add a child, move a person, edit a paragraph of the description; save; preview (`/loze/<house>` shows the child, the grown tree renders without console errors, the new person's page opens); submit; as owner open the request (tree changes, check ok), approve against the GitHub stub; the stub commit holds the family file with `peopleByAdmins: 1`.
- [ ] **Step 4: Commit** `docs: phase 6d — trees from the wiki and the tree editor`.
