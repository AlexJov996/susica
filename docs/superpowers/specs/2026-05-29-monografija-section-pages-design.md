# Монографија — Section Pages with Cinematic Hero Videos

**Date:** 2026-05-29
**Status:** Design — awaiting review
**Author:** Claude (Opus 4.8) + Aleksandar Jovanović

## 1. Goal

Turn the monograph *Сушица код Грачанице* into a browsable, cinematic on-site
experience: one new top-level section (`/monografija`) presenting the book part
by part. Each page opens with a short, muted, auto-looping AI-generated hero
video about that topic, followed by curated Cyrillic narrative and beautiful
scroll-triggered animations. Content is drawn from the full-book OCR
(`pdf-extract/text/`). Hero media is produced by a per-section agent pipeline:
agents write the content and the image/motion prompts; the Higgsfield CLI (Nano
Banana for the image, image-to-video for the clip) renders the assets.

## 2. Decisions (locked with user)

- **Granularity:** Hybrid — 5 book parts as the spine + deep-dive children for
  the content-heavy Део 2, plus a Прилози page. **12 pages incl. index.**
- **Placement:** New top-level route `/monografija`; it becomes the spine and
  links into the existing `/porodice` (3D family trees) and `/istorija` pages,
  which stay as they are.
- **Hero video style:** ~5s, muted, `autoplay` + seamless `loop`, `playsInline`;
  atmospheric/archival. Behaves like a living background, no audio.
- **Content source:** Full-book OCR in `pdf-extract/text/` (218 half-page `.md`
  files). The richest source; the only one covering all parts.
- **Architecture:** Approach A — static typed content modules + a dynamic route.
  No DB schema changes, no re-seed. Content is git-reviewable.
- **Generation:** One subagent per page produces content + prompts; the main
  session drives the Higgsfield CLI after the user runs `higgsfield auth login`.
  Agents never touch the CLI.

## 3. Page list

Route base: `/monografija`. Slugs are Latin (matches existing `o-selu`,
`istorija`, `porodice`). Nesting is logical (rendered via `parent`), not URL —
all pages are `/monografija/<slug>` for simplicity.

| # | Page | slug | parent | Source focus |
|---|------|------|--------|--------------|
| 0 | Index / spine | — | — | Front matter (О издању, Предговор, Рецензија), animated TOC |
| 1 | Део 1 — Опште одлике | `opste-odlike` | — | 1.1–1.6 geography, climate, hydrography, geology |
| 2 | Део 2 — Село и историја | `selo-susica` | — | 2.1–2.4 settlement, first records, traits |
| 3 | ↳ Школа „Свети Сава" | `skola` | selo-susica | 2.5 school building, 1998 opening, educated villagers |
| 4 | ↳ Народни и верски обичаји | `obicaji` | selo-susica | 2.10 слава, Божић, Прочка, Ђурђевдан |
| 5 | ↳ Културни и политички живот | `kulturni-zivot` | selo-susica | 2.7–2.9 culture/sport/politics 1918–1941 |
| 6 | ↳ Исељавање и демографија | `demografija` | selo-susica | 2.3 migrations + the 788→414 decline |
| 7 | Део 3 — Рат 1941–1945 | `rat` | — | 3.1–3.2 self-defense, parties, occupation |
| 8 | ↳ Погинули Сушичани | `poginuli` | rat | 3.3 the fallen — memorial roll |
| 9 | Део 4 — Послератни период | `posleratni-period` | — | 4.2–4.3 life 1953–1998, the zadruga |
| 10 | Део 5 — Становници | `stanovnici` | — | 5.1–5.6 clans; links into `/porodice` + 3D |
| 11 | Прилози | `prilozi` | — | Речник, war-participant lists, литература, белешка о писцу |

**~12 hero clips total** (index + 11).

## 4. Architecture

### 4.1 Content model (`content/sections/`)

One TypeScript module per page exporting a typed object; a registry aggregates
them.

```ts
// content/sections/types.ts
export type Block =
  | { kind: "heading"; text: string }
  | { kind: "paragraph"; text: string }
  | { kind: "pullquote"; text: string; cite?: string }
  | { kind: "list"; ordered?: boolean; items: string[] }
  | { kind: "stat"; value: string; label: string }
  | { kind: "figure"; src: string; caption: string };

export interface HeroMedia {
  video: string;        // /sections/<slug>/hero.mp4  (may not exist yet)
  webm?: string;        // /sections/<slug>/hero.webm
  poster: string;       // /sections/<slug>/hero-poster.webp
  alt: string;          // Cyrillic, accessibility
  imagePrompt: string;  // English, Nano Banana 6-component prompt (build input)
  motionPrompt: string; // English, image-to-video motion direction (build input)
}

export interface SectionPage {
  slug: string;
  part: string;         // "Део 2" | "Прилози" | "Део 1" ...
  parent?: string;      // slug of parent (children render indented in TOC)
  order: number;        // global ordering for nav
  kicker: string;       // small uppercase label, Cyrillic
  title: string;        // Cyrillic
  summary: string;      // lead paragraph, Cyrillic
  hero: HeroMedia;
  blocks: Block[];
  links?: { href: string; label: string }[]; // e.g. into /porodice
  sources?: string[];   // OCR page refs for provenance
}
```

`content/sections/index.ts` exports `sections: SectionPage[]` (ordered) and
`sectionBySlug: Map<string, SectionPage>`. The index page metadata
(front-matter blurbs + TOC) is its own small module `content/sections/_index.ts`.

`imagePrompt`/`motionPrompt` live in the content module so the generation script
is the single consumer and assets stay traceable to their prompt.

### 4.2 Routes

- `app/monografija/page.tsx` — Server Component. Renders index hero + animated
  TOC grouped by part (children indented under parents via `parent`).
- `app/monografija/[slug]/page.tsx` — Server Component. `generateStaticParams()`
  from the registry; `generateMetadata()` per page (title, description from
  `summary`, OG image = poster). Renders `<SectionHero>` + blocks + `links`.
  `notFound()` on unknown slug.

### 4.3 Components (`components/sections/`)

- `SectionHero.tsx` (`"use client"`) — `<video autoPlay muted loop playsInline
  poster={poster}>` with `<source>` webm+mp4. If `prefers-reduced-motion` →
  render poster `<img>` only, no video. If video asset missing → poster only; if
  poster missing → palette gradient placeholder. GSAP intro: kicker/title/summary
  fade + rise on mount. Page never breaks when media is absent.
- `Reveal.tsx` (`"use client"`) — IntersectionObserver wrapper; adds a reveal
  class when in view (opacity/translate via CSS transition). Honors
  `prefers-reduced-motion` (instant show). No new dependency. Used for blocks and
  TOC entries.
- `SectionBlocks.tsx` — pure renderer mapping `Block[]` → styled markup on the
  existing palette (`font-serif` body, `bark/sepia/ember`, `.grain`,
  `.container-wide`). Each block wrapped in `<Reveal>`.

### 4.4 Assets (`public/sections/<slug>/`)

`hero.mp4` (h264, 720p, ~5s, ≤ ~3MB), optional `hero.webm` (vp9), `hero-poster.webp`.
Committed as final assets (like `public/generated/`). Deployed via `public/`
(not excluded by `.vercelignore`). Source full-res image kept under
`pdf-extract/` working dir (gitignored), only web-optimized derivatives committed.

### 4.5 Navigation

Add a "Монографија" link to the site header/nav (wherever `/istorija`,
`/porodice` links live in `app/layout.tsx` or a nav component). Link the index
from the homepage CTAs.

## 5. Generation pipeline

Decoupled into phases so content ships independently of the credentialed,
credit-consuming video step.

**Phase A — Section→OCR mapping.** Parse the OCR `САДРЖАЈ` and heading anchors
(already visible in `pdf-extract/book.html`) to map each page to a half-page file
range in `pdf-extract/text/`. Output a small `sectionRanges` table consumed by
the agent dispatch.

**Phase B — Per-section agents (content + prompts).** Fan out one subagent per
page (user explicitly requested per-section agents). Each agent:
- reads only its OCR slice,
- returns **structured output**: `blocks` (Cyrillic, faithful to the book),
  `summary`, `kicker`, a detailed English `imagePrompt` (Nano Banana, 6-component:
  subject/action/context/composition/lighting/style, period-accurate, no text in
  image), and a `motionPrompt` (subtle camera/atmosphere motion suited to a 5s
  loop), plus `alt` and `sources`.
- The main session writes each result into `content/sections/<slug>.ts`.

**Phase C — Image generation (Nano Banana via Higgsfield CLI).** After
`higgsfield auth login` (user runs it; device-code OAuth, no API key), the main
session runs `scripts/generate-section-media.ts`: for each page, `higgsfield
generate` with the Nano Banana model + `imagePrompt` → download → keep full-res
in `pdf-extract/` working dir → `sharp` → `hero-poster.webp` in `public/`.
Idempotent (skip if poster exists).

**Phase D — Video generation (image-to-video via Higgsfield CLI).** For each
page, `higgsfield generate` image-to-video (best available model — Veo/Kling/
Seedance, chosen at run time by quality/cost via `higgsfield model` inspection),
feeding the Phase-C image + `motionPrompt`, 5s, 720p. Download → encode web mp4
(+ optional webm) → `public/sections/<slug>/hero.mp4`. Idempotent. Logs credit
cost per `higgsfield generate --estimate` before committing each job.

The CLI is installed per Higgsfield docs and verified with `higgsfield --version`
before Phase C. All CLI calls are sequential to keep auth/credits predictable.

## 6. Error handling

- **Missing media:** SectionHero degrades poster → gradient; pages render at all
  phases. Ship content before videos exist.
- **CLI failure / out of credits:** script logs the failing slug and continues;
  re-run resumes (idempotent skip of completed assets).
- **OCR gaps/garble:** ~9/91 family pages have OCR damage; agents flag low
  confidence in `sources`/notes; flagged pages get a manual Cyrillic pass before
  commit. Never auto-romanize; preserve diacritics.
- **Unknown slug:** `notFound()`.

## 7. Testing

Per CLAUDE.md conventions:
1. `pnpm exec tsc --noEmit` clean.
2. Each route returns 200 (curl) and renders in a real browser; scroll-reveal
   fires; hero autoplays muted + loops; `prefers-reduced-motion` shows poster.
3. After media gen: visually confirm clips loop seamlessly and are muted.
4. Log the feature to `docs/CHANGELOG.md`; log any bug to `docs/BUGS.md`.

No automated test suite exists (project convention); verification is type-check +
manual browser pass.

## 8. Phasing (incremental, shippable)

1. **Scaffold:** types, registry, routes, components, nav link — with stub
   content + gradient placeholders. Pages render 200.
2. **Content:** Phase A + B → real Cyrillic content + prompts in content modules.
3. **Media:** user authenticates → Phase C + D → hero images then videos land.
4. **Polish:** animation tuning, homepage CTA, CHANGELOG/BUGS, prod deploy.

## 9. Out of scope (YAGNI)

- DB-backed sections (Approach B) — no query need.
- MDX toolchain (Approach C).
- Narrated/voiceover videos — possible later; not now.
- Per-subsection pages beyond the hybrid list.
- Automating the Higgsfield browser OAuth — user runs `higgsfield auth login`.

## 10. Open questions / risks

- **Higgsfield CLI install method** and exact `generate`/model flag syntax to be
  confirmed against live `higgsfield --help` at Phase C (docs vary by reseller;
  we target the official CLI). Low risk — pipeline shape holds regardless.
- **Seamless looping:** if image-to-video clips don't loop cleanly, fall back to
  a crossfade loop in `SectionHero` or ping-pong playback. Decide at Phase D.
- **Asset weight:** keep total hero media within a sane deploy budget (~12 × ≤3MB).
