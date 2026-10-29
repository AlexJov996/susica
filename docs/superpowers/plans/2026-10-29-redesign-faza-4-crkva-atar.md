# Faza 4 — Црква и Атар: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The church of St Demetrius gets its story in six acts (`/crkva`, `/crkva/[cin]`) with a floor plan, its people and its tokens; the village land gets an interactive map on the boundary sketch with about forty places, each with its own page (`/atar`, `/atar/[mesto]`), and the processions' route. Both switch on in navigation, on the home page and in the link registry; `/o-selu` leads to `/atar`.

**Architecture:** Both are wiki collections read at build time through the existing loader (`lib/content/load.ts`), registry and autolink (`lib/links/`), rendered with the existing `Article` template. New are two frontmatter contracts (`Mesto`, `Cin`), one intro file per collection (`wiki/atar/_atar.md`, `wiki/crkva/_crkva.md`, skipped by the loader as a page and read by its own function), a map component (raster sketch + SVG overlay of points, layers and the procession route, with the same places as a plain list) and a floor-plan SVG drawn from the measured 1991 drawing. No database change.

**Tech Stack:** Next.js 15 App Router, gray-matter + existing markdown renderer, SVG, existing `WindowGrow` scene, Tailwind, Vitest, sharp (one-off crop).

**Spec:** `docs/superpowers/specs/2026-10-29-susica-redesign-design.md` (§2 goals 3–4, §4.2 `atar`/`crkva` frontmatter, §4.3 writing rules and lengths, §5 routes, §6 linking, §8 `/crkva` window, §9 phase 4, §10 map coords left to the builder).

## Sources

- **Church:** Јевтић 2020, део 3 „Векови сјаја и таме сушичке цркве“ (`pdf-extract/jevtic/susica-3.txt`), its sections give the six acts; part 4 for the consecration and frescoes (`susica-4.txt`); Крстић 1998 for the processions as he describes them (`pdf-extract/text/`). Photos `jevtic/3-*.webp`, `jevtic/4-03…4-20.webp` (`wiki/photos.md`).
- **Land:** Јевтић 2020, део 1 „Сушички атар“ (`susica-1.txt` ~l.167–184) and „Топоними потврђују национално порекло села“ (~l.481–508); Крстић on wells and fields; the procession route in part 3 „Сушичке литије“ (Рид → Доњи бунар → north fields → Доњи кладенац → meadows → south fields → vineyards → Црквиште).
- **Sketch:** `jevtic/1-07.webp`, „Скица разграничења села Сушице (КО Сушица)“, 1:30 000. Names on it: Рид, Брег, Лазине, Честа, the cadastral neighbours (Грачаница, Бадовац, Шашковац, Горња Гуштерица, Ливађе, Јањево).
- **Floor plan:** `jevtic/3-17.webp`, „Скица основе цркве Св. Димитрија у Сушици (1991)“, with measures (outer length 740, naos 492 × 510, apse, pilasters carrying the dome).

## Global Constraints

- All UI text Serbian Cyrillic; every paragraph has a source; longer passages from the books are quoted (`> … <cite>Јевтић, 2020</cite>`), not retold. Nothing invented: a place, a date, a person, a route stop or a part of the floor plan appears only if a book names it. Where the books disagree or are unclear, the text says „према књизи“ and keeps both.
- Lengths (spec §4.3): an act 600–1 200 words; a place 60–200 words. A place the books mention in less than two sentences gets **no page of its own**; it goes to the list „Још имена са атара“ in `_atar.md` with the book's sentence. Do not pad to reach forty.
- Map positions are approximate. A point read off the sketch has `approx: false`; one placed from the text's directions (north of the church, under Велетин …) has `approx: true`. The map always carries „Положаји су приближни“.
- The tone of the books holds in the sensitive passages (the church destroyed, 1999, Albanian neighbours, the „албанизација“ of names): quote rather than paraphrase there.
- The database is shared by prod, preview and local: **no `db push`, no `db:seed`, no schema change.**
- Tokens, type and reading rules as before: text ≥ 4.5:1, body 18px phone / 19–20px desktop, measure 62–68ch, tabular figures; `prefers-reduced-motion` shows the finished state.
- `pnpm check:links` stays clean (it runs inside `build`); `pnpm test`, `pnpm exec tsc --noEmit` clean after every task; test first (superpowers:test-driven-development).

## Review Focus

1. **Toponyms that are ordinary words** (Липе, Ступ, Плоче, Збег, Леска, Трешња, Забе, Лојзе, Брег): autolinking must not turn every „липе“ or „брег“ in a letopis text into a link to a field. Expect such places to carry `autolink: false`; they link only through a wikilink. Tested in Task 1.
2. **Two names for one place** („Дојан бунар“ / „Доњи бунар“, „Шашковачки поток“ / „Сушички поток“, „Бајрушов кладенац“ / „кладенац Св. Николе“): one page, every variant in `aliases`, and the registry never reports two places for one alias. Tested in Task 1; checked over the real content in Task 4.
3. **A letopis point that names a place** (`places: [crkviste]` etc., already in 13 files): once `/atar` is on, each slug must resolve to a page or the build fails, and the point shows „Где“. Tested in Task 7.
4. **The map on a phone with forty points**: points stay ≥ 24px tap targets, labels show only for the selected point and on hover/focus, the list under the map holds every place, and a layer switched off takes its points out of the Tab order. Tested in Task 2, checked in the browser in Task 8.
5. **Reduced motion and no JavaScript on `/crkva`**: the window scene shows the full picture, the six acts and the floor plan are server HTML. Tested in Task 5.

---

### Task 1: Contracts for places and acts

**Files:**
- Modify: `lib/content/types.ts`, `lib/content/load.ts`, `lib/links/registry.ts`, `lib/links/site.ts`
- Test: `tests/content/atar-crkva.test.ts`, `tests/links/registry.test.ts`

**Interfaces:**
- Produces:
  - `type MestoKind = "voda" | "brdo" | "potez" | "objekat"`; `interface Mesto extends BasePage { type: "mesto"; kind: MestoKind; coords: [number, number]; approx: boolean; autolink?: boolean; eras?: string[] }` — `coords` in percent of the cropped sketch, both 0–100.
  - `interface Cin extends BasePage { type: "cin"; order: 1|2|3|4|5|6; years: string; persons?: string[]; places?: string[] }`.
  - `interface AtarIntro { summary: string; bodyHtml: string; route: string[]; names: { name: string; text: string; source: string }[] }` read by `loadAtarIntro(root?)` from `wiki/atar/_atar.md` (`route` = place slugs in procession order).
  - `interface CrkvaIntro { summary: string; bodyHtml: string; people: { name: string; role: string; ref?: string; cin: number }[]; tokens: { title: string; photo: string; cin: number; text: string }[] }` read by `loadCrkvaIntro(root?)` from `wiki/crkva/_crkva.md` (`ref` = `kuca/slug` when the person is in a tree).
  - Registry: a page with `autolink: false` is registered (key, href, backlinks) but its aliases are not used for automatic links.
  - `collectionPages(site, "atar")` sorts by `title` in Serbian collation (no `order` on places), so prev/next go „по азбуци“.

- [ ] **Step 1: Write the failing tests** — loading a fixture `atar/` with a valid place returns it; `kind: "reka"`, `coords: [120, 4]` or a missing `approx` throw with the file name; a fixture `crkva/` with two acts of the same `order` throws; `loadAtarIntro` returns `route` and `names`; a `route` slug that is not a place throws; autolink over „ту су биле липе“ with a place „Липе“ (`autolink: false`) produces no link, while `[[atar:lipe|Липе]]` does; two places sharing an alias make `assembleSite` report the alias; atar pages come out „Алчин, Божанка, Велетин“ for slugs `alcin, bozanka, veletin` given in another order.
- [ ] **Step 2: Run** `pnpm test tests/content/atar-crkva.test.ts tests/links/registry.test.ts` — Expected: FAIL (types, loaders, rules missing).
- [ ] **Step 3: Implement** the validation in `readPage` per `type`, the two intro loaders, the registry rule and the atar sort.
- [ ] **Step 4: Run** the same tests and `pnpm test` — Expected: PASS.
- [ ] **Step 5: Commit** `feat(atar, crkva): page contracts, intro files, places that do not autolink`

### Task 2: The map of the land

**Files:**
- Create: `scripts/atar-sketch.ts` (one-off: crops the map frame out of `jevtic/1-07.webp` into `public/photos/atar/skica.webp`, keeps the caption out), `components/atar/AtarMap.tsx` (client), `components/atar/PlaceList.tsx`
- Modify: `app/globals.css`, `wiki/photos.md` (row for `atar/skica.webp`, source Јевтић 2020, део 1)
- Test: `tests/atar/map.test.tsx`

**Interfaces:**
- Consumes: `Mesto`, `AtarIntro` (Task 1).
- Produces: `<AtarMap places={MapPlace[]} route={string[]} compact?: boolean />` where `MapPlace = { slug; title; kind; coords; approx; href }`; `<PlaceList places={MapPlace[]} names={AtarIntro["names"]} />`.

The map is the sketch as an image with an SVG overlay (`viewBox="0 0 100 100"`, `preserveAspectRatio="none"`) at the same box. Each place is an `<a href>` point with its title as accessible name; the label shows on hover, focus and selection only. Four layer toggles (Воде, Брда, Потези, Објекти) as buttons with `aria-pressed`; a layer switched off hides its points and gives them `tabIndex={-1}`. A fifth toggle „Литије“ draws the route as a polyline through the `route` places in order, with a legend line from the book. Under the map: „Положаји су приближни.“ `compact` (home page) shows the eight places passed, no toggles, no route.

- [ ] **Step 1: Write the failing tests** — server render: one link per place with `href`, positioned at `left:{x}%; top:{y}%`; four layer buttons `aria-pressed="true"`; the note „Положаји су приближни“; no route drawn until „Литије“ is on; the route polyline has as many points as `route` slugs; `compact` renders no buttons. Client (happy-dom): pressing „Воде“ sets `aria-pressed="false"` and the water points get `tabindex="-1"` and `hidden`. `PlaceList` groups by kind with Serbian headings and lists `names` with their sources.
- [ ] **Step 2: Run** `pnpm test tests/atar/map.test.tsx` — Expected: FAIL.
- [ ] **Step 3: Implement** the crop script (run once: `pnpm exec tsx scripts/atar-sketch.ts`, commit the WebP), the two components and their CSS (24px hit area on points, labels with background for contrast).
- [ ] **Step 4: Run** the tests — Expected: PASS.
- [ ] **Step 5: Commit** `feat(atar): map of the land on the boundary sketch`

### Task 3: Atar routes

**Files:**
- Create: `app/(novi)/atar/page.tsx`, `app/(novi)/atar/[mesto]/page.tsx`
- Test: `tests/atar/routes.test.tsx`

**Interfaces:**
- Consumes: `AtarMap`, `PlaceList` (Task 2); `Article`, `getSite`, `neighbours`, `kudaDalje` (existing); `loadAtarIntro` (Task 1).

`/atar`: heading, intro summary and body from `_atar.md`, the map, the list, sources. `/atar/[mesto]`: `Article` with marker = kind in words (Вода, Брдо, Потез, Објекат), crumbs Сушица › Атар › title, a small `AtarMap compact` with only this place, backlinks („Помиње се у“), prev/next по азбуци. `generateStaticParams` from the collection.

- [ ] **Step 1: Write the failing test** — with a fixture site of two places: the list page links both; a place page renders its marker, crumbs, and prev/next to the other place; an unknown slug calls `notFound`.
- [ ] **Step 2: Run** — Expected: FAIL.
- [ ] **Step 3: Implement** the two pages.
- [ ] **Step 4: Run** — Expected: PASS; `pnpm exec tsc --noEmit` clean.
- [ ] **Step 5: Commit** `feat(atar): /atar and /atar/[mesto]`

### Task 4: Content of the land

**Files:**
- Create: `wiki/atar/*.md` (one per place), `wiki/atar/_atar.md`

**Interfaces:**
- Consumes: the contract of Task 1; the slugs already used in letopis (`crkviste`, `veliki-bunar`, `dojan-bunar`, `sejace`, `rid`, `brekce`, `cuka`) must exist.

- [ ] **Step 1:** Read the sources listed above end to end and draw up the list: every toponym with the sentences the books give it. Places with two or more sentences get a page; the rest go to `names` in `_atar.md`. Expect about forty pages; write down the count you actually get and why.
- [ ] **Step 2:** Positions: open the cropped sketch, place the names printed on it (`approx: false`), then every other place from the text's directions relative to the village, the church, the roads and the cadastral neighbours (`approx: true`). Record each direction you used in a comment line in the file's frontmatter (`# положај: „северно од Црквишта“`).
- [ ] **Step 3:** Write the places in batches of ten: `title`, `slug`, `kind`, `coords`, `approx`, `aliases` (every variant the books use), `autolink: false` for ordinary words, `summary` (2 sentences), `sources`, body 60–200 words with quotes; `hero` only when a photo shows that place. `_atar.md`: summary, the „Сушички атар“ passage as body, `route` from „Сушичке литије“, `names`.
- [ ] **Step 4:** After each batch: `pnpm check:links` → 0 errors, and no new „ambiguous“ warning caused by a place alias; `pnpm test`.
- [ ] **Step 5:** Commit per batch `content(atar): места 1–10` …, last `content(atar): увод, литије, остала имена`.

### Task 5: The church pages and the floor plan

**Files:**
- Create: `components/crkva/FloorPlan.tsx`, `components/crkva/ActsTimeline.tsx`, `app/(novi)/crkva/page.tsx`, `app/(novi)/crkva/[cin]/page.tsx`
- Test: `tests/crkva/pages.test.tsx`

**Interfaces:**
- Consumes: `Cin`, `CrkvaIntro` (Task 1); `WindowGrow` (`components/scenes/WindowGrow.tsx`); `Article`.
- Produces: `<FloorPlan parts={{ id: "oltar" | "naos" | "pilastri"; cin: number }[]} />`, `<ActsTimeline acts={Cin[]} />`.

`FloorPlan` is an SVG drawn to the measures of the 1991 drawing (outer 740 long; naos 492 × 510; the apse to the east; the four dome pilasters), with only the parts the drawing names: олтарска апсида, наос, пиластри носачи кубета; each part is a link to the act that tells it; caption „Према скици основе из 1991, Јевтић 2020“. Nothing the drawing does not show (the later narthex, bell tower) is drawn; the acts tell them. `/crkva`: `WindowGrow` intro on the church photo, intro summary, `ActsTimeline` (six acts vertical: years, title, summary, photo, link), the floor plan, „Људи цркве“ (name, role, link to the person when `ref`, the act), „Знамења“ (photo, title, one sentence, link to the act). `/crkva/[cin]`: `Article` like a letopis point, marker = `years`, prev/next by `order`.

- [ ] **Step 1: Write the failing tests** — server render of `/crkva` with fixtures: six act links in order 1–6; the floor plan has three linked parts with accessible names; a person with `ref` links to `/loze/<ref>`, one without is plain text; tokens show their photo and link to their act; with reduced motion stubbed the window shows the full image (no scale transform in the markup); `/crkva/[cin]` renders marker and prev/next.
- [ ] **Step 2: Run** `pnpm test tests/crkva/pages.test.tsx` — Expected: FAIL.
- [ ] **Step 3: Implement** the components and pages.
- [ ] **Step 4: Run** — Expected: PASS; `tsc` clean.
- [ ] **Step 5: Commit** `feat(crkva): six acts, floor plan, people and tokens`

### Task 6: Content of the church

**Files:**
- Create: `wiki/crkva/1-*.md` … `6-*.md`, `wiki/crkva/_crkva.md`

The six acts follow the sections of Jevtić's part 3 (titles may be shortened, never invented):

| order | slug | from the book |
|---|---|---|
| 1 | `1-srednjovekovni-sjaj` | Средњовековни сјај сушичке цркве; Значајно археолошко откриће; Историјске чињенице; Храм на најлепшем месту; Сушички поп Радица |
| 2 | `2-isposnici` | Јако средиште српских испосника и духовника; Велетин; Шашковачка црква и испоснице |
| 3 | `3-zlo-i-mrak` | Време зла и мрака; Од цркве до црквишта; Стари дуб |
| 4 | `4-osveceni-temelji` | Освештани темељи цркве у Сушици (1991); Сушичке литије; Прекид и обнова литија |
| 5 | `5-obnova` | Почетак обнове; Држава гради цркву; Иконостас израдио муслиман; Рат зауставио завршетак |
| 6 | `6-povratak-ikonostasa` | Нађени иконостас; парохијски дом; припрата; солунско звоно; фрескописање; освећење (део 4) |

- [ ] **Step 1:** Write each act (600–1 200 words, `years`, `summary`, `hero`, `sources` with part and section, `persons` as `kuca/slug` where the person is in a tree, `places` from the atar slugs), quotes for the long passages, wikilinks to letopis points (`1321-povelja`, `1350-crkva`, `1455-defter`, `1991-otkrice`, `2015-osvecenje`, `2019-manastir`) where the act meets them.
- [ ] **Step 2:** `_crkva.md`: summary, short body, `people` (everyone the acts name in a role: priests, builders, painters, donors; role in the book's words), `tokens` (the objects with a photo: стари дуб, надгробна плоча, флорини, иконостас, солунско звоно, фреска Мајке Божје — only those the acts tell).
- [ ] **Step 3:** After acts 1–3 and 4–6: `pnpm check:links` → 0 errors; resolve „ambiguous“ warnings with `kuca/slug` wikilinks; `pnpm test`.
- [ ] **Step 4:** Commit `content(crkva): чинови 1–3`, `content(crkva): чинови 4–6, људи и знамења`.

### Task 7: Switch on

**Files:**
- Modify: `lib/content/routes.ts` (`/atar`, `/crkva`), `next.config.ts` (`/o-selu` → `/atar`), `app/(novi)/letopis/[slug]/page.tsx` (block „Где“), `components/page/Article.tsx` (slot for it), `app/(novi)/page.tsx` + `components/home/Atar.tsx`, `components/home/Crkva.tsx`, nav/footer if they need more than `ENABLED_ROUTES`
- Test: `tests/redirects.test.ts`, `tests/content/routes.test.ts`, `tests/letopis/where.test.tsx`

- [ ] **Step 1: Write the failing tests** — `/o-selu` → `/atar` in the redirect map; `linkableCollections()` includes `atar` and `crkva`; a letopis point with `places: [crkviste]` renders „Где“ with a link to `/atar/crkviste`; a point naming an unknown place slug makes `check-links` report an error; the nav lists Летопис · Лозе · Атар · Црква in that order.
- [ ] **Step 2: Run** — Expected: FAIL.
- [ ] **Step 3: Implement**; home: „Атар“ section with `AtarMap compact` and eight places (the ones the letopis names first, then the largest waters and hills), „Црква“ section with three photos and one sentence from `_crkva.md`, each linking on.
- [ ] **Step 4: Run** `pnpm test`, `pnpm check:links`, `tsc` — Expected: all clean.
- [ ] **Step 5: Commit** `feat: Атар и Црква у навигацији, на почетној и у регистру`

### Task 8: Close the phase

- [ ] **Step 1:** `pnpm build` locally — Expected: success (it runs `check-links`).
- [ ] **Step 2:** Browser, dev server with `SITE_ACCESS_DISABLED=1`: `/atar` on desktop and at 375px (layers, route, keyboard, list), two place pages, `/crkva` (window scene, reduced motion), two acts, home page; no console errors. `node .agents/skills/design-taste-frontend/scripts/inspect.mjs` on `/atar`, one place, `/crkva`, one act → 0 FAIL.
- [ ] **Step 3:** `docs/CHANGELOG.md` entry; `docs/BUGS.md` for anything found; `CLAUDE.md` routing section gains the four routes.
- [ ] **Step 4:** Commit, push the branch, Vercel preview deploy; production only on the owner's word (spec §5: phases 4–5 ship to production as they finish).
