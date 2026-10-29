# Faza 3 — Лозе: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every house from the database gets its own growing tree (`/loze/[kuca]`), every person their own page (`/loze/[kuca]/[osoba]`), `/loze` lists the houses by clan, person names in the text become links, and the branch is ready for the switch-over (old code gone, redirects in place, preview builds no longer touch the shared database).

**Architecture:** `mockups/tree/engine.js` is ported to a TypeScript class split in two: a pure layout (`lib/tree/layout.ts`, tested, also used to draw the server-rendered thumbnails) and a canvas renderer (`components/tree/engine.ts`) that a React client component wraps. Tree data comes from Prisma through `lib/data/houses.ts`, reusing the slugs from `loadPeopleIndex()` so links and pages always agree. Turning on `/loze` in `ENABLED_ROUTES` switches on person links in the registry that phase 1–2 already built.

**Tech Stack:** Next.js 15 App Router, Prisma (read only), Canvas 2D, GSAP ScrollTrigger + Lenis (existing `useScene`), Tailwind, Vitest.

**Spec:** `docs/superpowers/specs/2026-10-29-susica-redesign-design.md` (§5 routes and switch-over, §6 linking, §8 Дрво, §9 phase 3). Mockup: `mockups/tree/1-drvo.html`, `engine.js`, `page.js`, `tree.css`.

## Global Constraints

- All UI text Serbian Cyrillic; never invent content. Names, years and spouses are shown as they are in the database (seeded from Krstić); display normalisation only (see Task 1).
- The database is shared by prod, preview and local: **no `db push`, no `db:seed`, no schema change** in this phase. Person slugs stay computed at read time (`lib/data/people.ts`).
- Every person in the tree is a `<button>` with the person's name; the same people are also reachable as plain links in server HTML (no-JS, crawlers, screen readers).
- `prefers-reduced-motion`: the tree shows fully grown, no pulses, no sway; camera moves are instant.
- Tokens: base `#0c0a08`, surface `#181512`, ink `#f2ede6`, muted `#aaa39b`, gold `#c9a45a`. Fonts Playfair Display / Onest. Text ≥ 4.5:1.
- Body text 18px phone / 19–20px desktop, measure 62–68ch.
- `pnpm check:links` must stay clean; it runs inside `build`.
- Every task: test first (superpowers:test-driven-development), `pnpm exec tsc --noEmit` clean.

## Review Focus

1. **A house with several roots** (`andrejevic-branislava-save-i-blagoja` 3, `krasnici-krasnici-alimcevici` 5, `kostic-stavra` 2): the tree must still have one trunk. Expect a house root (not a person, not a button) labelled with the surname. Tested in Task 1.
2. **A house with no people** (`porodice-roma`, n=0): no tree page, no dead link from `/loze`. Tested in Task 4.
3. **The biggest house** (`micic`, 164 people, 10 generations) on a phone: the frame budget holds (no long tasks > 50 ms while idle) and labels below generation 3 stay hidden until zoom. Checked in the browser pass of Task 8.
4. **Navigating away from a tree page** (client navigation): the animation loop, the resize listener and the IntersectionObserver are released. Tested in Task 2.
5. **Two people with the same name in one house**: different slugs, and the person page, the tree card and the registry all point at the same URL for the same id. Tested in Task 3.

---

### Task 1: Tree data from the database

**Files:**
- Create: `lib/tree/types.ts`, `lib/tree/build.ts`, `lib/data/houses.ts`
- Test: `tests/tree/build.test.ts`

**Interfaces:**
- Consumes: `loadPeopleIndex()` (`lib/data/people.ts`) for slugs; `prisma` for full person rows.
- Produces:
  - `type TreeNode = { id: string; name: string; years?: string; spouse?: string; href?: string; house?: true; children: TreeNode[] }` (`house: true` only on the synthetic root; it has no `href`).
  - `buildHouseTree(house: { surname: string; slug: string }, people: HousePerson[]): TreeNode | null` — `null` when `people` is empty.
  - `displayName(s: string): string` — a word written entirely in capitals becomes title case (`"НИКОЛА"` → `"Никола"`, `"МАКСИМ и ЂИРКО"` → `"Максим и Ђирко"`); anything else is returned unchanged.
  - `yearsLabel(birth: number | null, death: number | null): string | undefined` — `"1818–1928"`, `"1922–"`, `"–1973"`, `undefined`.
  - `houseParagraphs(description: string | null): string[]` — splits on real blank lines and on the literal `\n\n` the wiki source carries; trims; drops empties.
  - `type HousePerson = { id; slug; name; nickname; spouseName; birthYear; deathYear; parentId; generation; siblingOrder; isCasualty; casualtyNote }`.
  - `loadHouses(): Promise<House[]>` and `loadHouse(slug): Promise<House | null>` in `lib/data/houses.ts` (React `cache`), where `House = { slug; surname; branch; clan; founderName; description; treeNumber; pdfPages; people: HousePerson[] }`; `slug` of each person is taken from `loadPeopleIndex()` by id.

- [ ] **Step 1: Write the failing tests** — `buildHouseTree` with one root returns that person as root with children in `siblingOrder`; with three roots returns `{ house: true, name: "Андрејевић", children: [3 roots] }`; with `[]` returns `null`; every person node has `href: "/loze/<house>/<slug>"`; `displayName` cases above plus `"Јован"` unchanged; `yearsLabel` four cases; `houseParagraphs("а\\n\\nб\n\nв")` → `["а","б","в"]`.
- [ ] **Step 2: Run** `pnpm test tests/tree/build.test.ts` — Expected: FAIL, module not found.
- [ ] **Step 3: Implement** `lib/tree/build.ts` (pure) and `lib/data/houses.ts` (Prisma, one `findMany` with people ordered by generation, siblingOrder, name).
- [ ] **Step 4: Run** `pnpm test tests/tree/build.test.ts` — Expected: PASS.
- [ ] **Step 5: Commit** `feat(loze): house tree data from the database`

### Task 2: Port the growing tree

**Files:**
- Create: `lib/tree/layout.ts`, `components/tree/engine.ts`
- Test: `tests/tree/layout.test.ts`, `tests/tree/engine.test.ts`

**Interfaces:**
- Consumes: `TreeNode` (Task 1).
- Produces:
  - `type LaidNode = { id; node: TreeNode; d: number; p: LaidNode | null; c: LaidNode[]; X: number; Y: number; w: number; desc: number; ctrl?: [P,P,P,P]; ws?: number; we?: number; s0?: number; s1?: number }`
  - `layoutTree(root: TreeNode, seed = 1321): { nodes: LaidNode[]; D: number; L: number; roots: Root[]; leaves: Leaf[] }` — the `prep` + `place` of `engine.js`, upright layout only, world 1400 × 1000.
  - `class GrowingTree { constructor(el: HTMLElement, o: { data: TreeNode; onGen?(gen: number, total: number, names: string[]): void; onSelect?(n: LaidNode | null): void }); setProgress(p: number): void; focus(n: LaidNode, z?: number): void; find(q: string): LaidNode[]; zoomAt(f: number, px?: number, py?: number): void; reset(): void; resize(): void; destroy(): void; nodes: LaidNode[] }`

Port only the `upright` layout and the `gold` style; drop `rings`, `etching`. The house root (`house: true`) gets no button and is drawn as the trunk base; its name is shown by the side panel, not on the canvas. Buttons carry `data-id`, `aria-label="<name>, <years>"`. Add two-finger pinch zoom to `controls()` (pointer events, distance ratio → `zoomAt` at the midpoint). `destroy()` cancels the animation frame, removes the window resize listener, disconnects the IntersectionObserver and empties the people layer.

- [ ] **Step 1: Write the failing tests** — `layoutTree`: same input twice gives identical `X/Y` (seeded); every non-root node has `Y < parent.Y`; all `X` within `[0, 1400]`, `Y` within `[0, 1000]`; `desc` of root equals node count; `D` equals max depth. `engine.test.ts` (jsdom, canvas `getContext` stubbed): constructing on a fixture with 4 people creates 4 buttons (the synthetic root none); `find("ј")` is case-insensitive prefix match; after `destroy()` `cancelAnimationFrame` was called with the last id and the people layer is empty; under a `matchMedia` stub reporting reduced motion, `setProgress(0.2)` leaves progress at 1.
- [ ] **Step 2: Run** `pnpm test tests/tree` — Expected: FAIL, modules not found.
- [ ] **Step 3: Implement** `layout.ts`, then `engine.ts` on top of it.
- [ ] **Step 4: Run** `pnpm test tests/tree` — Expected: PASS.
- [ ] **Step 5: Commit** `feat(loze): growing tree engine in TypeScript`

### Task 3: Person view model

**Files:**
- Create: `lib/tree/person.ts`
- Test: `tests/tree/person.test.ts`

**Interfaces:**
- Consumes: `House`, `HousePerson` (Task 1).
- Produces: `personView(house: House, slug: string): PersonView | null` with `PersonView = { person: HousePerson; name: string; years?: string; spouse?: string; bookNote?: string; parent?: Ref; line: Ref[] /* parent → root */; children: Ref[]; siblings: Ref[]; prevSibling?: Ref; nextSibling?: Ref; generation: number }`, `Ref = { href: string; name: string; years?: string }`.
  - `bookNote` is the `nickname` when it is not equal to `spouseName` (the parser stores the spouse in parentheses there too), shown as „у књизи: (…)“.

- [ ] **Step 1: Write the failing tests** — on a fixture house with two „Јован“ (different parents, slugs `jovan`, `jovan-petar`): `personView(h, "jovan-petar").parent.name === "Петар"`; `line` ends at the root; `siblings` excludes the person; `prevSibling/nextSibling` follow `siblingOrder`; `bookNote` is `undefined` for `nickname: "Магда", spouseName: "Магда"` and `"Ванче"` for `nickname: "Ванче"`; unknown slug → `null`. Plus: the slug in the view equals the slug `loadPeopleIndex` assigns (use `assignPersonSlugs` on the same fixture).
- [ ] **Step 2: Run** `pnpm test tests/tree/person.test.ts` — Expected: FAIL.
- [ ] **Step 3: Implement** `lib/tree/person.ts`.
- [ ] **Step 4: Run** — Expected: PASS.
- [ ] **Step 5: Commit** `feat(loze): person view model`

### Task 4: `/loze` and house thumbnails

**Files:**
- Create: `app/(novi)/loze/page.tsx`, `components/tree/TreeThumb.tsx`, `lib/tree/clans.ts`
- Modify: `lib/content/routes.ts` (add `"/loze"`)
- Test: `tests/tree/clans.test.ts`, `tests/content/routes.test.ts`

**Interfaces:**
- Consumes: `loadHouses()`, `layoutTree()`.
- Produces: `CLANS: { key: string; title: string; lead: string }[]` in order RAJKOVCANI „Рајковчани“, MARKOVCANI „Марковчани“, OTHER_SERBIAN „Остале српске куће“, ALBANIAN „Албанске куће“, ROMA „Ромске куће“; `groupHouses(houses): { clan; houses: House[] }[]` — skips houses with no people, keeps clan order, sorts by `treeNumber` then surname. `TreeThumb({ data: TreeNode })` — server SVG of the laid-out branches (straight parent→child lines, stroke width from `w`), `aria-hidden`.

Each house is one link: surname (+ branch), founder (`displayName`), people count, generations, „стабло N“ when `treeNumber`, and the thumbnail. Page intro is one sentence that only states counts computed from data.

- [ ] **Step 1: Write the failing tests** — `groupHouses` drops a house with 0 people, orders clans as listed, orders houses by `treeNumber`; `isEnabled("/loze")` is true and `linkableCollections()` unchanged.
- [ ] **Step 2: Run** — Expected: FAIL.
- [ ] **Step 3: Implement** clans, thumbnail, page; enable the route.
- [ ] **Step 4: Run** `pnpm test` and `pnpm check:links` — Expected: PASS; check-links now resolves the 13 person wikilinks in Letopis (0 unresolved). Ambiguity warnings are read and listed in the ledger.
- [ ] **Step 5: Commit** `feat(loze): houses by clan`

### Task 5: `/loze/[kuca]` — the tree page

**Files:**
- Create: `app/(novi)/loze/[kuca]/page.tsx`, `components/tree/GrowingTree.tsx` (client), `components/tree/Lineage.tsx` (server)
- Modify: `app/globals.css` (tree styles ported from `mockups/tree/tree.css`, under `.tree`)
- Test: `tests/tree/lineage.test.tsx`

**Interfaces:**
- Consumes: `loadHouse`, `buildHouseTree`, `houseParagraphs`, `GrowingTree` engine, `useScene`, `getSite()` (registry for autolinking the description with `scope: { familySlug }`), `Breadcrumbs`, `Sources`, `MentionedIn`, `KudaDalje`.
- Produces: `<GrowingTree data={TreeNode} title={string} email?={string} />`; `<Lineage data={TreeNode} />` — nested `<ol>` of links, one per person, grouped by parent.

Page order: crumbs (Сушица › Лозе › Презиме) → title and one line of counts → scroll scene (hold 4, phone hold 2) with side panel (generation note, search, person card with name, years, spouse, line to root, „Цела страна“ link, and „Додај фотографију или причу“ mailto only when `SITE_CONTACT_EMAIL` is set) and the canvas with zoom buttons → „О кући“ paragraphs (autolinked) → „Сви чланови“ `Lineage` (inside `<details>` on phone) → sources („Крстић 1998, стабло N“) → „Помиње се у“ for `family:<slug>` → Куда даље (previous/next house in the same clan, one person named in the description). `generateStaticParams` from `loadHouses()` minus empty houses; `notFound()` otherwise.

- [ ] **Step 1: Write the failing test** — `Lineage` on a 3-generation fixture renders one `<a href="/loze/h/slug">` per person and nests children under their parent's `<li>`; the synthetic house root renders no link.
- [ ] **Step 2: Run** — Expected: FAIL.
- [ ] **Step 3: Implement** components, CSS, page.
- [ ] **Step 4: Run** `pnpm test`, `pnpm exec tsc --noEmit`, `pnpm check:links` — Expected: PASS. Dev server (`SITE_ACCESS_DISABLED=1`): `curl` `/loze/krstic`, `/loze/micic`, `/loze/andrejevic-branislava-save-i-blagoja` → 200; `/loze/porodice-roma` → 404.
- [ ] **Step 5: Commit** `feat(loze): house page with the growing tree`

### Task 6: `/loze/[kuca]/[osoba]` — the person page

**Files:**
- Create: `app/(novi)/loze/[kuca]/[osoba]/page.tsx`, `components/tree/PersonFacts.tsx`
- Test: `tests/tree/person-facts.test.tsx`

**Interfaces:**
- Consumes: `personView` (Task 3), `getSite()` backlinks for `person:<kuca>/<slug>`, `MentionedIn`, `NextPrev`, `KudaDalje`, `Breadcrumbs`.
- Produces: `<PersonFacts view={PersonView} />` — a `<dl>`: Године, Супружник, Родитељ (link), Деца (links), Браћа и сестре (links), Колено, Лоза (links parent → root), and „Страдао“ with `casualtyNote` when `isCasualty`.

Page: crumbs (Сушица › Лозе › Кућа › Име) → name large, years in gold → `PersonFacts` → `bookNote` → „Помиње се у“ → mailto button (only with `SITE_CONTACT_EMAIL`, subject „Сушица — <Име> (<Кућа>)“) → `NextPrev` (previous/next sibling, labels „Претходно“/„Следеће“) → Куда даље (parent, first child, the house). No invented biography: no placeholder text. `generateStaticParams` returns every person of every house.

- [ ] **Step 1: Write the failing test** — `PersonFacts` renders the parent and each child as links; omits rows with no data (no empty „Супружник“); shows „Страдао“ only when `isCasualty`.
- [ ] **Step 2: Run** — Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `pnpm test`, `tsc`, `check:links` — Expected: PASS. `curl` `/loze/andrejevic-maksim/aleksa` → 200 and contains a link back to `/letopis/1941-okupacija` under „Помиње се у“.
- [ ] **Step 5: Commit** `feat(loze): person pages`

### Task 7: Home section and links into the trees

**Files:**
- Modify: `app/(novi)/page.tsx`, `scripts/check-links.ts` (scan `components/tree`)
- Create: `components/home/Loze.tsx`
- Test: `tests/links/check.test.ts` (one case)

Home gets the Дрво between the Odometer and Census (spec §5): Krstić tree via `<GrowingTree>` with search, a heading „Лозе“, one sentence with the counts from data, and a link „Све куће“ to `/loze`. Krstić is chosen because it is tree 1 and the book's own house.

- [ ] **Step 1: Write the failing test** — `checkHrefs` flags a hand-written `/loze/nepostoji` and accepts `/loze/krstic` when the site has that family.
- [ ] **Step 2: Run** — Expected: FAIL (person/family hrefs not yet known to `checkHrefs`, or `components/tree` not scanned).
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `pnpm test`, `pnpm check:links`, `pnpm build` — Expected: PASS.
- [ ] **Step 5: Commit** `feat(home): the growing tree on the homepage`

### Task 8: Switch-over readiness

**Files:**
- Modify: `next.config.ts` (redirects), `package.json` (`vercel-build`, remove unused deps), `middleware.ts` matcher if `/pristup` moves, `CLAUDE.md`, `docs/CHANGELOG.md`, `docs/BUGS.md`
- Move: `app/(staro)/pristup/page.tsx` → `app/(novi)/pristup/page.tsx` restyled in Film
- Delete: rest of `app/(staro)/`, `components/three/`, `components/sections/`, `components/ui/` (after grep shows no use from `(novi)`), `content/sections/`, `scripts/generate-*`, `scripts/check-sections.ts`
- Test: `tests/redirects.test.ts`

**Interfaces:**
- Produces: `redirects()` with permanent redirects `/porodice` → `/loze`, `/porodice/:slug` → `/loze/:slug`, `/istorija` and `/istorija/:path*` → `/letopis`, `/o-selu` → `/`, `/monografija` and `/monografija/:path*` → `/`, `/stara` → `/`. (`/o-selu` → `/atar` and `/monografija` → `/o-knjigama` change when those routes exist, phases 4–5.)
- `vercel-build`: `prisma generate && (test "$VERCEL_ENV" = production && prisma db push --skip-generate || true) && pnpm check:links && next build` — the `--accept-data-loss` flag is dropped.

- [ ] **Step 1: Write the failing test** — imports `next.config.ts`, awaits `redirects()`, asserts each pair above and `permanent: true`; asserts `package.json` `vercel-build` contains `VERCEL_ENV` and not `accept-data-loss`.
- [ ] **Step 2: Run** — Expected: FAIL.
- [ ] **Step 3: Implement**, delete old code, remove dependencies no file imports any more (`three`, `@react-three/*`, and any other whose `grep` comes back empty), `pnpm install`.
- [ ] **Step 4: Run** `pnpm test`, `tsc`, `pnpm build` — Expected: PASS. Browser pass with taste tools (`inspect.mjs`, `scenes.mjs`) on `/loze`, `/loze/krstic`, `/loze/micic`, one person page, `/` — no FAIL; phone viewport on `/loze/micic` checked for idle long tasks; reduced motion shows the grown tree. Log findings in BUGS.md, feature in CHANGELOG.md, update CLAUDE.md (routing, three.js section removed).
- [ ] **Step 5: Commit** `chore: switch-over readiness — redirects, old site removed, preview builds leave the database alone`; push; preview deploy.

The merge to `main` and the production switch are **not** part of this plan: they are the owner's call after a phone pass of the preview.
