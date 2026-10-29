# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What This Repository Is

A **Next.js 15 + React Three Fiber** site documenting the Serbian village of Sušica near Gračanica (Kosovo and Metohija). Content comes from the monograph *Sušica kod Gračanice* by Krsta G. Krstić (Belgrade, 1998).

Two layers coexist:
- **`wiki/`** — an Obsidian vault that is the canonical source of truth for content (91 family-tree markdown pages, 10 concept pages, 4 entity pages, all Cyrillic). The original 200MB scanned PDF (`Susica.pdf`) is the upstream source; it is gitignored and not deployed.
- **`app/`, `components/`, `lib/`, `prisma/`** — the Next.js app that parses the wiki at seed-time into a Postgres DB and renders it as a public website with animated 3D family trees.

The wiki is not consumed at runtime — it is consumed once by `prisma/seed.ts`. Editing wiki content requires re-seeding to take effect.

## Stack

| Layer | Choice |
|---|---|
| Framework | Next.js 15 (App Router, TypeScript) |
| 3D | React Three Fiber + drei + @react-three/postprocessing |
| Animation | GSAP timeline driving a single `uGrowth` shader uniform |
| DB | PostgreSQL via Prisma (Neon-backed Vercel Postgres in prod) |
| Styling | Tailwind CSS, custom palette (`bark`, `leaf`, `sepia`, `ember`) |
| Package manager | pnpm |
| AI image gen | Google Gemini 2.5 Flash Image (via REST, free tier) |

Hosting: Vercel project `aleksandarjovanovic251-1338s-projects/susica`, live at https://susica.vercel.app.

## Commands

```bash
pnpm dev                 # Next.js dev server on :3000
pnpm build               # prisma generate + next build (local prod build)
pnpm vercel-build        # build script Vercel runs (adds prisma db push)
pnpm db:push             # sync schema to DB (no migration history)
pnpm db:seed             # parse wiki/ and populate the DB (idempotent: deleteMany + reinsert)
pnpm db:studio           # Prisma Studio
pnpm gen:images          # generate AI assets to public/generated/ (idempotent: skips existing)

pnpm exec tsc --noEmit   # type-check
pnpm exec vercel deploy --prod --yes   # ship a production deploy
pnpm exec vercel env pull .env --yes   # refresh local env from Vercel
```

`pnpm test` runs Vitest (`tests/**`). Three.js and scroll scenes still need a browser pass: `node .agents/skills/design-taste-frontend/scripts/{inspect,scenes}.mjs <url>` with the dev server started with `SITE_ACCESS_DISABLED=1`.

## Architecture

### Data pipeline

```
wiki/families/*.md         (indented bullets, Cyrillic)
        │
        ▼
lib/parser/parseFamily.ts   ─ extracts "## Породично стабло" section, builds person tree from indent depth
lib/parser/parseClanIndex   ─ groups families by clan (Рајковчани/Марковчани/Other/Albanian/Roma)
lib/parser/slugify.ts       ─ Cyrillic + Latin diacritics → lowercase hyphenated ASCII slugs
        │
        ▼
prisma/seed.ts              ─ writes Family + Person rows (parent-child via parentId self-ref)
        │
        ▼
Neon Postgres
        │
        ▼
app/**/page.tsx             ─ Server Components fetch via `lib/db.ts` (Prisma singleton)
```

The parser is the single point of truth for genealogy structure. Indent depth becomes `Person.generation`; sibling order is preserved; spouse (`× NAME`) and dates (`(YYYY–YYYY)`) are extracted by regex. Roughly 9 of 91 families have OCR damage and parse to zero people — they're skipped, not errored.

### Three.js family tree

The centerpiece is `components/three/FamilyTree3D.tsx` plus `scene/` and `hooks/`:

- **`useTreeLayout`** turns flat `Person[]` into a 3D tree: Y = generation, X spread = sqrt(leaf count), seeded PRNG jitter (`family.id` is the seed → same shape every visit). Each node carries a quadratic Bezier curve from parent's tip to its position.
- **`scene/Branches.tsx`** merges all branches into one `BufferGeometry` via `TubeGeometry`-style hand-built attribute arrays. Per-vertex `aLengthT`, `aGenStart`, `aGenEnd`, `aBaseAttach` drive growth.
- The growth shader hides ungrown vertices by collapsing them to their branch's base attachment point. Animation is one GSAP-tweened `uGrowth: 0..1` uniform — never per-frame CPU work.
- **`scene/PersonLabels.tsx`** uses drei `<Html>` (not `<Text>`) for Cyrillic rendering. Each label fades in when its branch reveal completes.
- **`useDeviceTier`** detects low/mid/high (cores, memory, pointer type) and gates DPR, bloom, tube segments, and AA.
- `prefers-reduced-motion` shortcut: skip animation, jump to final state.

`HeroScene.tsx` on the homepage is a separate lightweight scene (stylized abstract tree + motes) — not the same component.

### Routing

Two route groups share one root layout (`app/layout.tsx`, fonts only):

```
app/(novi)/              — the new site (redesign/v2), Film theme, Nav/Footer/Grain/QuietLayer/Smooth
  page.tsx               — home: WindowGrow scene, WhatIs, Odometer over onHome points, Census, FromBooks
  letopis/page.tsx       — all timeline points grouped by century
  letopis/[slug]/page.tsx — one point (Article template)
app/(staro)/             — the old site, unchanged until the switch-over (spec §5): istorija, o-selu, porodice, monografija, pristup, stara
```

`lib/content/routes.ts` `ENABLED_ROUTES` lists the new routes that exist; nav, footer, home sections and the link registry only point at those. Enable a route there when its pages ship.

### Content and links (new site)

- Narrative content is Markdown in `wiki/<collection>/` (frontmatter contract in `lib/content/types.ts`; `sources` is required). People come from Postgres via `lib/data/people.ts` with slugs computed at read time.
- `lib/links/site.ts` `getSite()` builds the registry, renders pages (wikilinks `[[letopis:slug|label]]`, `[[kuca/slug|Име]]`, `[[!plain]]`, photo embeds `![[jevtic/1-08.webp]]`), auto-links full names, years and places, and computes backlinks.
- `pnpm check:links` (also part of `build` and `vercel-build`) fails on dead wikilinks, pages without outgoing links, missing photos and hand-written hrefs in components that lead nowhere.
- Photos: `pnpm extract:books` pulls them from `knjige/*.docx` into `public/photos/jevtic/`; captions live in `wiki/photos.md` and survive re-runs.

### AI image pipeline

`scripts/generate-images.ts` reads a registry (`scripts/image-prompts.ts`) of ~12 prompts and posts each to `gemini-2.5-flash-image:generateContent`, converting PNG → WebP via `sharp` to `public/generated/<slug>.webp`. Idempotent — re-runs skip existing files. Requires `GEMINI_API_KEY` from `.env`. **Do not rename a function `process` in scripts** — it shadows `globalThis.process` via hoisting and breaks env access.

### Vercel deploy

- `.vercelignore` excludes `Susica.pdf`, `wiki/`, `.obsidian/`, `.idea/`, `_templates/` from upload (otherwise the 200MB PDF tanks the bundle).
- `vercel-build` script runs `prisma db push --accept-data-loss --skip-generate` before build, so schema changes propagate on each prod deploy. Re-seeding production data is a separate manual step (`pnpm db:seed` locally with `DATABASE_URL` pointing at prod).
- GitHub auto-deploy isn't wired — pushes to `main` don't trigger Vercel until a Login Connection is added at vercel.com/account/login-connections. Until then, manual `vercel deploy --prod`.

## Working Conventions

- **Log every new feature.** When a feature is added, append a short entry to `docs/CHANGELOG.md` (date, summary, files touched, follow-up open questions). This keeps the project history scannable without `git log` archaeology.
- **Log every bug.** When a bug is found and fixed, append it to `docs/BUGS.md` (symptom, root cause, fix, prevention). The point is to prevent re-introducing the same mistake — read this file before working on a related area.
- **Test every change before claiming done.** A change is not complete until:
  1. `pnpm exec tsc --noEmit` passes (no TS errors), and
  2. the affected page is opened in a real browser (dev server or a Playwright smoke test) and the relevant interaction is exercised. Three.js changes especially: verify the canvas renders without console errors and the animation reaches its final state.
  Server-only changes still need a `curl` or HTTP fetch to the affected route returning 200.

## UI / Language Conventions

- **All UI text is Serbian Cyrillic**. Preserve every diacritic. Never auto-romanize.
- **All user-facing communication is Serbian**.
- Two main clans, every family file is mapped to one of these or to Other/Albanian/Roma in `wiki/families/_index.md`: **Рајковчани** (Крстић branches) and **Марковчани** (Мацић/Столић/Трајковић/Максимовић/Петковић/Петровић…).
- The wiki frontmatter schema (still authoritative for new pages):
  ```yaml
  ---
  type: entity | concept | source | meta
  title: "Page Title"
  created: YYYY-MM-DD
  updated: YYYY-MM-DD
  tags: [tag1, tag2]
  status: seed | developing | complete
  sources: ["wiki/sources/Susica PDF.md"]
  ---
  ```

## Reading the PDF (if extracting more data)

`Susica.pdf` is a scanned document — `pdftotext` returns nothing. Use vision:

```bash
pdftoppm -r 250 -png -f PAGE -l PAGE Susica.pdf /tmp/out/page
# PDF pages 1–109 ≠ book page numbers; each PDF page shows two book pages.
# Family trees start around PDF page 65. PDF page 88 ≈ book pages 174–175.
```

After enriching `wiki/families/*.md`, re-run `pnpm db:seed` (locally for SQLite-style verification, then again pointed at prod `DATABASE_URL` to update Neon).

## Where to look first

When starting a session, `wiki/hot.md` and `wiki/index.md` are the fastest way to load context about the source material. For code-level work, `components/three/FamilyTree3D.tsx` + `hooks/useTreeLayout.ts` + `scene/Branches.tsx` are where most of the visual complexity lives.
