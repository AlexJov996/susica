# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What This Repository Is

A **Next.js 15** site documenting the Serbian village of Sušica near Gračanica (Kosovo and Metohija). Content comes from three books: *Sušica kod Gračanice* by Krsta G. Krstić (Belgrade, 1998), *Sušica kod Gračanice – sedam vekova opstanka* by Đorđe and Nebojša Jevtić (2020), and *Zapisi o srpskim porodicama iz Dobrotina i Sušice* by Radovan S. Milić (Belgrade, 2024; phone scans in `knjige/Zapisi.pdf`, gitignored, transcript in `pdf-extract/zapisi/text/`).

Two layers coexist:
- **`wiki/`** — an Obsidian vault that is the canonical source of truth for content (91 family-tree markdown pages, 10 concept pages, 4 entity pages, all Cyrillic). The original 200MB scanned PDF (`Susica.pdf`) is the upstream source; it is gitignored and not deployed.
- **`app/`, `components/`, `lib/`, `prisma/`** — the Next.js app that reads the wiki and renders it as a public website with growing family trees. Postgres holds only the admin's accounts and drafts (the old Family/Person tables are no longer read).

Family trees (`wiki/families/`) and the narrative collections (`wiki/letopis/` …) are read at build time (and per request in a draft preview); there is no seed since phase 6d (2026-10-30).

## Stack

| Layer | Choice |
|---|---|
| Framework | Next.js 15 (App Router, TypeScript) |
| Family tree | Canvas 2D engine (`components/tree/engine.ts`) with HTML buttons per person |
| Animation | GSAP ScrollTrigger scroll scenes + Lenis |
| DB | PostgreSQL via Prisma (Neon-backed Vercel Postgres in prod) |
| Styling | Tailwind CSS, Film tokens in `app/globals.css` |
| Package manager | pnpm |

Hosting: Vercel project `aleksandarjovanovic251-1338s-projects/susica`, live at https://susica.rs (also https://susica.vercel.app); `lib/content/meta.ts` `SITE_URL` is the address shared links, the site map and robots use.

## Commands

```bash
pnpm dev                 # Next.js dev server on :3000
pnpm build               # prisma generate + next build (local prod build)
pnpm vercel-build        # build script Vercel runs (prisma db push on production only)
pnpm db:push             # sync schema to DB (no migration history)
pnpm db:export           # JSON snapshot of the old Family + Person tables to pdf-extract/ (no longer read by the site)
pnpm check:families      # count gate over wiki/families (also in pnpm test)
pnpm db:studio           # Prisma Studio

pnpm exec tsc --noEmit   # type-check
git push origin main                   # ship a production deploy (Vercel builds from GitHub)
pnpm exec vercel env pull .env --yes   # refresh local env from Vercel
```

`pnpm test` runs Vitest (`tests/**`). The tree canvas and scroll scenes still need a browser pass: `node .agents/skills/design-taste-frontend/scripts/{inspect,scenes}.mjs <url>` with the dev server started with `SITE_ACCESS_DISABLED=1`.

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
lib/data/source.ts          ─ familiesFromWiki(): every house through lib/content/wikiFs (drafts overlay it), memoised per overlay
        │
        ▼
app/**/page.tsx             ─ Server Components via lib/data/houses.ts and lib/data/people.ts
```

The parser is the single point of truth for genealogy structure. Indent depth becomes `Person.generation`; sibling order is preserved; spouse (`× NAME (YYYY–YYYY)`), dates (`(YYYY–YYYY)`, `(–YYYY)` = death only) and the note after `—` are extracted by regex. The 35 family files are one per tree of Krstić's book (`scripts/trees-table.ts` maps tree number → file → house slug → PDF pages); they were re-read from the book on 2026-10-29 (drawing for structure, the prose next to it for data) and each carries `peopleInDrawing`/`peopleInText` plus „Напомене о читању“. `pnpm check:families` (in `pnpm test`) fails when a file's people don't match its drawing count, when a spouse is merged into a name, or when a house slug drifts. `peopleByAdmins` (written by the tree editor) counts the people admins added or removed since the re-read, so the gate still holds; years run up to the current year. Milić's records (one paragraph per man, verbatim, `{стр. N}` at the end) sit under „## Записи Радована Милића“ at the end of a family file; a record's bold head is `[[кућа/особа|…]]` when it is that tree person (`lib/tree/records.ts`, checked by `checkRecords` in `check:links`), shown on the house and person pages. Since 2026-12-03 the trees follow Milić where he and Krstić describe the same person (rules in `docs/superpowers/stabla-milic-uputstvo.md`; Krstić's value stays in „Напомене о читању“, new people are `+1` lines), and the house Петровић exists only from Milić (no `treeNumber`). A tree edit in the admin carries the records' links to moved slugs (`relinkRecords` in `lib/admin/tree.ts`); `pnpm tree:people <house|all>` prints the current slugs. Tools: `pnpm tree:crops <n>` (upright 250 dpi crops of a tree's pages into `pdf-extract/trees/<n>/`), `pnpm tree:preview <n>` (HTML of a file's tree). The reading brief for agents is `docs/superpowers/stabla-uputstvo.md`.

### Growing family tree

`lib/data/houses.ts` loads every house with its people (slugs from `lib/data/people.ts`). `lib/tree/build.ts` turns them into a `TreeNode` tree (several founders hang under a synthetic house root that is not a person), `lib/tree/layout.ts` places the branches (pure, seeded: same shape every visit; also draws the `/loze` thumbnails), and `components/tree/engine.ts` draws them on a canvas with one `<button>` per person. `components/tree/GrowingTree.tsx` wraps it in a scroll scene: the tree grows while the stage is held, then zoom, drag, pinch and name search work. Reduced motion shows the grown tree. `components/tree/Lineage.tsx` lists every person as plain links under the tree.

### Routing

Two route groups share one root layout (`app/layout.tsx`, fonts only):

```
app/(novi)/                    — the site, Film theme, Nav/Footer/Grain/QuietLayer/Smooth
  page.tsx                     — home: WindowGrow scene, WhatIs, Odometer, the tree of Јовановић и Столић (`HOME_HOUSE` in components/home/Loze.tsx), Census, FromBooks
  letopis/page.tsx             — all timeline points grouped by century
  letopis/[slug]/page.tsx      — one point (Article template)
  loze/page.tsx                — houses by clan, with tree thumbnails
  loze/[kuca]/page.tsx         — one house: growing tree, description, every member
  loze/[kuca]/[osoba]/page.tsx — one person
  atar/page.tsx                — the land: boundary sketch as a map (components/atar), places by kind, procession route
  atar/[mesto]/page.tsx        — one place
  crkva/page.tsx               — the church: six acts, floor plan (components/crkva), people, tokens
  crkva/[cin]/page.tsx         — one act
  zivot/page.tsx, zivot/[tema] — themes of village life
  ljudi/page.tsx, ljudi/[osoba] — personalities; `person: kuca/slug` links the tree and takes over that person's full name in text
  brojevi/page.tsx             — tables of numbers with SVG charts (components/brojevi); a table has no page, its href is `/brojevi#<slug>`; `total` is the book's sum, never computed
  dokumenti/page.tsx, dokumenti/[slug] — facsimiles; `transcript: true` only when the body is the book's printed text; no automatic person links on these pages
  galerija/page.tsx            — every photo of wiki/photos.md by part of the book, with the pages that show it (lib/content/gallery.ts)
  recnik/page.tsx, o-knjigama/page.tsx — read wiki/recnik.md and wiki/o-knjigama.md through renderInSite (checked by check-links)
  spomen/page.tsx              — memorial lists; a group has no page, its href is `/spomen#<slug>`; names in frontmatter (`ref` to a tree person, else the house when the surname names exactly one)
app/(pristup)/pristup/         — the password page, no navigation
app/admin/                     — the admin (own layout, light theme): prijava, strane, strane/[...path], stabla, mapa, slike, moje, zahtevi, zahtevi/[id], admini
```

Old routes (`/porodice`, `/istorija`, `/o-selu` → `/atar`, `/monografija` → `/o-knjigama`, `/stara`) redirect permanently (`next.config.ts`). `wiki/atar/_atar.md` and `wiki/crkva/_crkva.md` hold each collection's intro (route of the processions, other names; people, tokens, floor-plan parts); places whose name is an ordinary word carry `autolink: false`.

`lib/content/routes.ts` `ENABLED_ROUTES` lists the new routes that exist; nav, footer, home sections and the link registry only point at those. Enable a route there when its pages ship.

### Content and links (new site)

- Narrative content is Markdown in `wiki/<collection>/` (frontmatter contract in `lib/content/types.ts`; `sources` is required). People come from Postgres via `lib/data/people.ts` with slugs computed at read time.
- `lib/links/site.ts` `getSite()` builds the registry, renders pages (wikilinks `[[letopis:slug|label]]`, `[[kuca/slug|Име]]`, `[[!plain]]`, photo embeds `![[jevtic/1-08.webp]]`), auto-links full names, years and places, and computes backlinks.
- `pnpm check:links` (also part of `build` and `vercel-build`) fails on dead wikilinks, pages without outgoing links, missing photos and hand-written hrefs in components that lead nowhere.
- Photos: `pnpm extract:books` pulls them from `knjige/*.docx` into `public/photos/jevtic/`; captions live in `wiki/photos.md` and survive re-runs.

### Admin (drafts of wiki files, approved by the owner)

Spec: `docs/superpowers/specs/2026-10-30-admin-panel-design.md` (phases 6a text pages, 6b pictures, 6c structured fields, 6d trees).

- **Who:** `AdminUser` rows, role OWNER (approves) or EDITOR. Sign-in is a one-time link by mail (`lib/admin/auth.ts`); the session is an HMAC cookie `susica-admin` (`lib/admin/session.ts`, edge-safe). `middleware.ts` keeps `/admin` and `/api/admin` for signed-in admins and lets them past the site password.
- **Drafts:** a `Draft` is the whole new text of one wiki file plus the git blob sha it started from. One open draft (DRAFT, WAITING, RETURNED) per file; the rules are pure in `lib/admin/rules.ts`. Editable files and fields: `lib/admin/file.ts` `EDITABLE` (title, summary, sources and the body; other frontmatter is kept byte for byte).
- **Editor:** Tiptap (`components/admin/Editor.tsx`, schema in `components/admin/editor/extensions.ts`). `lib/admin/doc.ts` turns a wiki body into the editor document and back; every editable file must round-trip exactly (`tests/admin/roundtrip.test.ts`, `tests/admin/editor.test.tsx`). Change the wiki dialect there first.
- **One seam for wiki reads:** every loader reads through `lib/content/wikiFs.ts`. In draft mode `lib/admin/overlay.ts` (imported by `app/(novi)/layout.tsx`) serves the previewed draft for its author or the owner; an approval check uses `withOverlay()`. Never read `wiki/` with `fs` directly in a loader.
- **Pictures (6b):** an upload is shrunk in the browser (`components/admin/shrink.ts`), re-encoded by sharp to WebP ≤ 2400 px without metadata (`lib/admin/images.ts`) and kept in `DraftImage` until approval, served only to the author and the owner by `/api/admin/slika/[id]`. Names are `admin/<slug>-<6 hex>.webp`. The preview overlay carries a draft's pictures (`PreviewOverlay.images`), so `getPhoto` and the register see them. The register (`wiki/photos.md`) is edited on „Слике“ as a draft of its own; rows go through `lib/admin/register.ts` (a bar in a value is `\|`).
- **Page data (6c):** every other frontmatter value is edited through `lib/admin/schema.ts` (per type: which keys, labels, kinds — text, year, yes/no, choice, link target, picture, coordinates, lists, records, a number table) and written back by `lib/admin/frontmatter.ts`, which touches only changed keys and changed list items (flow stays flow; an unchanged record keeps its line). The server takes from the browser only keys the file's schema allows (`lib/admin/values.ts`). Number tables use `lib/admin/cells.ts` (Serbian number entry; an untouched cell keeps its value). `type`, `slug`, `created`, `order` and new files are not editable. Spomen groups, number tables and `recnik.md` are editable like pages.
- **The atar map:** a place's `coords` are picked on the sketch (`components/admin/CoordsPicker.tsx`: a click or tap places the point, the point itself drags, arrows move it half a percent; the other places show faintly). `/admin/mapa` shows every place on the sketch and opens its form (`lib/admin/atar.ts` `adminPlaces`); one place is one request as always. The request shows the old and new position on the sketch (`CoordsDiff`, `coordsChange` in `lib/admin/coords.ts`).
- **Trees (6d):** a house is its family file. `lib/admin/tree.ts` reads it as the description („## Опис“, paragraphs and `### ` subheadings) and the people of „## Породично стабло“ (a flat list with depth) and writes them back: an unchanged person keeps their line byte for byte, a changed one gets a line in the wiki's form, and a person whose fields would not read back as themselves (parentheses, `×`, dashes, stars) is refused. Moves are pure in `lib/admin/treeOps.ts`; the editor is `components/admin/TreeForm.tsx` on `/admin/strane/families/<file>`, listed on `/admin/stabla`. Approval also runs `checkFamily`. A changed name or birth year changes the person's URL: the request lists the addresses that disappear (`treeChanges` in `lib/admin/diff.ts`) and `checkAll` lists pages that link to them.
- **Publishing:** approval (`lib/admin/publish.ts`) checks the draft (loaders + `checkAll`), refuses when `main` moved past the draft's base sha, and commits to `main` in one Git Data API commit (`lib/admin/github.ts` `commit`, author = the admin): the page, its new pictures under `public/photos/admin/`, and the register with their rows appended to `main`'s current version. It then mails the author; the push deploys it. **Pull before editing the wiki locally:** admins commit to `main` too.
- **Env:** `ADMIN_SESSION_SECRET`, `ADMIN_OWNER_EMAIL`, `ADMIN_MAIL_FROM`, `RESEND_API_KEY`, `GITHUB_REPO`, `GITHUB_TOKEN` (see `.env.example`). Locally `MAIL_OUTBOX` and `GITHUB_STUB_DIR` replace Resend and GitHub.
- **Database:** the admin tables reach production through `vercel-build`'s `prisma db push`. Never run admin flows locally against the shared database: the Neon `dev` branch's addresses are in the git-ignored `.env.dev` (the `susica-admin-dev` launch configuration loads it with a mail outbox and a GitHub stub). A preview of an admin branch needs `DATABASE_URL`/`POSTGRES_URL_NON_POOLING` set for that branch in Vercel (Preview) to the dev branch.

### Vercel deploy

- `.vercelignore` excludes `Susica.pdf`, `.obsidian/`, `.idea/`, `_templates/` from upload; `wiki/` is uploaded because the site reads it at build time.
- `vercel-build` runs `prisma db push --skip-generate` only when `VERCEL_ENV=production`: preview builds use the same Neon database as the live site and must not change it. Without `--accept-data-loss` a destructive schema change fails the build instead of dropping data.
- GitHub is connected to Vercel (since 2026-10-30): a push to `main` on `github.com/AlexJov996/susica` deploys production; other branches get preview deploys. `vercel deploy --prod` is no longer needed.

## Working Conventions

- **Log every new feature.** When a feature is added, append a short entry to `docs/CHANGELOG.md` (date, summary, files touched, follow-up open questions). This keeps the project history scannable without `git log` archaeology.
- **Log every bug.** When a bug is found and fixed, append it to `docs/BUGS.md` (symptom, root cause, fix, prevention). The point is to prevent re-introducing the same mistake — read this file before working on a related area.
- **Test every change before claiming done.** A change is not complete until:
  1. `pnpm exec tsc --noEmit` passes (no TS errors), and
  2. the affected page is opened in a real browser (dev server or a Playwright smoke test) and the relevant interaction is exercised. Tree changes especially: verify the canvas renders without console errors and the tree reaches its grown state.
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

After enriching `wiki/families/*.md`, run `pnpm check:families`; the push deploys it (no seed). Pull first: admins commit tree edits to `main`.

## Where to look first

When starting a session, `wiki/hot.md` and `wiki/index.md` are the fastest way to load context about the source material. For code-level work, `lib/links/` (registry, autolinking, backlinks) and `components/tree/engine.ts` + `lib/tree/layout.ts` are where most of the complexity lives.
