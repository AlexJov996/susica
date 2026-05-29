# Монографија Section Pages Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build `/monografija` — a 12-page on-site presentation of the monograph, each page opening with a muted auto-looping AI-generated hero video, with Cyrillic narrative and scroll-triggered animations.

**Architecture:** Static typed content modules under `content/sections/` drive a dynamic `app/monografija/[slug]` route (Approach A — no DB). Hero media is produced by per-section subagents (content + prompts) then rendered by the Higgsfield CLI (Nano Banana image → image-to-video). Media presence is tracked by a committed `media-manifest.json`, so pages render at every phase regardless of whether videos exist yet.

**Tech Stack:** Next.js 15 App Router (Server Components), TypeScript, Tailwind (bark/leaf/sepia/ember palette), GSAP + IntersectionObserver for animation, `tsx` for scripts, `sharp` for images, `ffmpeg` for video, Higgsfield CLI for generation.

> **Project testing convention (CLAUDE.md):** there is NO unit-test framework and Three/React pages can't be assertion-tested. "Test" here means: `pnpm exec tsc --noEmit` clean + a runnable verification (a `tsx` validation script, a `curl`/browser 200 check, or a `grep` assertion). Each task's verification step is concrete and runnable. This is the project's established verification model, not a deviation invented here.

---

## File structure

**Create:**
- `content/sections/types.ts` — `Block`, `HeroMedia`, `SectionPage` types
- `content/sections/_index.ts` — index-page metadata (front-matter blurbs + TOC intro)
- `content/sections/registry.ts` — aggregates modules → `sections`, `sectionBySlug`, helpers
- `content/sections/opste-odlike.ts` … `prilozi.ts` — 11 page modules (stubs first, filled in Phase 2)
- `content/sections/media-manifest.json` — `{ "ready": string[] }` (starts `{ "ready": [] }`)
- `components/sections/Reveal.tsx` — IntersectionObserver scroll-reveal wrapper
- `components/sections/SectionHero.tsx` — video/poster/gradient hero
- `components/sections/SectionBlocks.tsx` — `Block[]` renderer
- `components/sections/SectionTOC.tsx` — index table of contents
- `app/monografija/page.tsx` — index route
- `app/monografija/[slug]/page.tsx` — section route
- `scripts/section-ranges.ts` — slug → OCR file-range map (build input for agents)
- `scripts/generate-section-media.ts` — Higgsfield CLI orchestration (image + video)

**Modify:**
- `components/ui/SiteHeader.tsx` — add Монографија nav link
- `app/page.tsx` — add a homepage CTA to `/monografija`
- `docs/CHANGELOG.md`, `docs/BUGS.md` — log per convention

---

# Phase 1 — Scaffold (renders with placeholders, no media, no agents)

## Task 1: Content types

**Files:**
- Create: `content/sections/types.ts`

- [ ] **Step 1: Write the types**

```ts
// content/sections/types.ts
export type Block =
  | { kind: "heading"; text: string }
  | { kind: "paragraph"; text: string }
  | { kind: "pullquote"; text: string; cite?: string }
  | { kind: "list"; ordered?: boolean; items: string[] }
  | { kind: "stat"; value: string; label: string };

export interface HeroMedia {
  /** Cyrillic, for accessibility + OG. */
  alt: string;
  /** English Nano Banana prompt (6-component). Build input only. */
  imagePrompt: string;
  /** English image-to-video motion direction. Build input only. */
  motionPrompt: string;
}

export interface SectionPage {
  slug: string;
  part: string;        // "Део 1" | "Део 2" | "Прилози" ...
  parent?: string;     // slug of parent; children indent under it in the TOC
  order: number;       // global nav ordering
  kicker: string;      // small uppercase label (Cyrillic)
  title: string;       // Cyrillic
  summary: string;     // lead paragraph (Cyrillic)
  hero: HeroMedia;
  blocks: Block[];
  links?: { href: string; label: string }[];
  sources?: string[];  // OCR page refs, provenance
}
```

- [ ] **Step 2: Verify it type-checks**

Run: `pnpm exec tsc --noEmit`
Expected: PASS (no errors).

- [ ] **Step 3: Commit**

```bash
git add content/sections/types.ts
git commit -m "feat(monografija): section content types"
```

## Task 2: Stub content modules (all 11 pages)

**Files:**
- Create: `content/sections/opste-odlike.ts`, `selo-susica.ts`, `skola.ts`, `obicaji.ts`, `kulturni-zivot.ts`, `demografija.ts`, `rat.ts`, `poginuli.ts`, `posleratni-period.ts`, `stanovnici.ts`, `prilozi.ts`
- Create: `content/sections/_index.ts`

- [ ] **Step 1: Write each stub module**

Use this exact shape per file (example shown for `opste-odlike`; repeat for every slug, varying `slug/part/parent/order/kicker/title/summary` per the table below, leaving `blocks: []` and prompt fields as short stubs — Phase 2 fills them):

```ts
// content/sections/opste-odlike.ts
import type { SectionPage } from "./types";

export const opsteOdlike: SectionPage = {
  slug: "opste-odlike",
  part: "Део 1",
  order: 1,
  kicker: "Део 1",
  title: "Опште одлике",
  summary: "Географија, рељеф, клима, воде и тло сушичког краја.",
  hero: {
    alt: "Пејзаж сушичког краја",
    imagePrompt: "TODO-phase2",
    motionPrompt: "TODO-phase2",
  },
  blocks: [],
  sources: [],
};
```

Per-file values (`const` name = camelCase of slug):

| file | slug | part | parent | order | kicker | title |
|---|---|---|---|---|---|---|
| opste-odlike | opste-odlike | Део 1 | — | 1 | Део 1 | Опште одлике |
| selo-susica | selo-susica | Део 2 | — | 2 | Део 2 | Село и историја |
| skola | skola | Део 2 | selo-susica | 3 | Школа | Школа „Свети Сава" |
| obicaji | obicaji | Део 2 | selo-susica | 4 | Обичаји | Народни и верски обичаји |
| kulturni-zivot | kulturni-zivot | Део 2 | selo-susica | 5 | Живот | Културни и политички живот |
| demografija | demografija | Део 2 | selo-susica | 6 | Демографија | Исељавање и демографија |
| rat | rat | Део 3 | — | 7 | Део 3 | Рат 1941–1945 |
| poginuli | poginuli | Део 3 | rat | 8 | Помен | Погинули Сушичани |
| posleratni-period | posleratni-period | Део 4 | — | 9 | Део 4 | Послератни период |
| stanovnici | stanovnici | Део 5 | — | 10 | Део 5 | Становници Сушице |
| prilozi | prilozi | Прилози | — | 11 | Прилози | Прилози |

For `stanovnici` add:
```ts
  links: [{ href: "/porodice", label: "Погледај породична стабла →" }],
```

`summary` stubs (one Cyrillic sentence each — replace in Phase 2):
- selo-susica: `"Насеље, географски положај, први писани помени и људи Сушице."`
- skola: `"Подизање школске зграде и нова школа „Свети Сава" отворена 1998."`
- obicaji: `"Сеоска слава, Божић, Прочка и Ђурђевдан."`
- kulturni-zivot: `"Културни, спортски и политички живот између два рата."`
- demografija: `"Кретање становништва и велико исељавање краја XX века."`
- rat: `"Сушица у Другом светском рату — самоодбрана и страдање."`
- poginuli: `"Помен Сушичанима који су положили живот."`
- posleratni-period: `"Живот села од 1953. до 1998. и патријархална задруга."`
- stanovnici: `"Родови и породице Сушице — Рајковчани, Марковчани и други."`
- prilozi: `"Речник, ратни спискови, литература и белешка о писцу."`

- [ ] **Step 2: Write `_index.ts`**

```ts
// content/sections/_index.ts
import type { Block } from "./types";

export const indexHero = {
  alt: "Поглед на село Сушицу у долини код Грачанице",
  imagePrompt: "TODO-phase2",
  motionPrompt: "TODO-phase2",
};

export const indexIntro: Block[] = [
  {
    kind: "paragraph",
    text:
      "Монографија „Сушица код Грачанице" Крсте Г. Крстића (Београд, 1998) " +
      "овде је представљена део по део — од општих одлика краја до родова његових становника.",
  },
];
```

- [ ] **Step 3: Verify type-check**

Run: `pnpm exec tsc --noEmit`
Expected: PASS.

- [ ] **Step 4: Commit**

```bash
git add content/sections/
git commit -m "feat(monografija): stub content modules for all 12 pages"
```

## Task 3: Registry + validation script

**Files:**
- Create: `content/sections/registry.ts`
- Create: `content/sections/media-manifest.json`
- Create: `scripts/check-sections.ts`

- [ ] **Step 1: Write the manifest**

```json
{ "ready": [] }
```
(file: `content/sections/media-manifest.json`)

- [ ] **Step 2: Write the registry**

```ts
// content/sections/registry.ts
import type { SectionPage } from "./types";
import manifest from "./media-manifest.json";
import { opsteOdlike } from "./opste-odlike";
import { seloSusica } from "./selo-susica";
import { skola } from "./skola";
import { obicaji } from "./obicaji";
import { kulturniZivot } from "./kulturni-zivot";
import { demografija } from "./demografija";
import { rat } from "./rat";
import { poginuli } from "./poginuli";
import { posleratniPeriod } from "./posleratni-period";
import { stanovnici } from "./stanovnici";
import { prilozi } from "./prilozi";

export const sections: SectionPage[] = [
  opsteOdlike, seloSusica, skola, obicaji, kulturniZivot, demografija,
  rat, poginuli, posleratniPeriod, stanovnici, prilozi,
].sort((a, b) => a.order - b.order);

export const sectionBySlug = new Map(sections.map((s) => [s.slug, s]));

const ready = new Set((manifest as { ready: string[] }).ready);
export const isMediaReady = (slug: string): boolean => ready.has(slug);

/** Top-level (no parent) sections, in order. */
export const topLevelSections = sections.filter((s) => !s.parent);
/** Children of a given parent slug, in order. */
export const childrenOf = (slug: string): SectionPage[] =>
  sections.filter((s) => s.parent === slug);

/** Hero asset paths derived from slug convention. */
export const heroPaths = (slug: string) => ({
  mp4: `/sections/${slug}/hero.mp4`,
  webm: `/sections/${slug}/hero.webm`,
  poster: `/sections/${slug}/hero-poster.webp`,
});
```

- [ ] **Step 3: Write the validation "test"**

```ts
// scripts/check-sections.ts
// Validates the section registry. Exit non-zero on any violation.
import { sections, sectionBySlug } from "../content/sections/registry";

const errors: string[] = [];
const seen = new Set<string>();
for (const s of sections) {
  if (seen.has(s.slug)) errors.push(`duplicate slug: ${s.slug}`);
  seen.add(s.slug);
  if (!s.slug || !s.title || !s.kicker || !s.part) errors.push(`missing required field on ${s.slug}`);
  if (s.parent && !sectionBySlug.has(s.parent)) errors.push(`${s.slug}: unknown parent ${s.parent}`);
  if (!s.hero?.alt) errors.push(`${s.slug}: hero.alt missing`);
}
const orders = sections.map((s) => s.order);
if (new Set(orders).size !== orders.length) errors.push("duplicate order values");

if (errors.length) {
  console.error("✗ section registry invalid:\n" + errors.map((e) => "  - " + e).join("\n"));
  process.exit(1);
}
console.log(`✓ ${sections.length} sections valid`);
```

- [ ] **Step 4: Run the validation**

Run: `pnpm tsx scripts/check-sections.ts`
Expected: `✓ 11 sections valid`

- [ ] **Step 5: Type-check + commit**

```bash
pnpm exec tsc --noEmit
git add content/sections/registry.ts content/sections/media-manifest.json scripts/check-sections.ts
git commit -m "feat(monografija): section registry + validation script"
```

## Task 4: Reveal component

**Files:**
- Create: `components/sections/Reveal.tsx`

- [ ] **Step 1: Write it**

```tsx
// components/sections/Reveal.tsx
"use client";
import { useEffect, useRef, useState } from "react";

export function Reveal({
  children,
  delay = 0,
  className = "",
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      setShown(true);
      return;
    }
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true);
          io.disconnect();
        }
      },
      { threshold: 0.15, rootMargin: "0px 0px -10% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={`transition-all duration-700 ease-out ${
        shown ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"
      } ${className}`}
    >
      {children}
    </div>
  );
}
```

- [ ] **Step 2: Type-check + commit**

```bash
pnpm exec tsc --noEmit
git add components/sections/Reveal.tsx
git commit -m "feat(monografija): scroll-reveal component"
```

## Task 5: SectionHero component

**Files:**
- Create: `components/sections/SectionHero.tsx`

- [ ] **Step 1: Write it**

```tsx
// components/sections/SectionHero.tsx
"use client";
import { useEffect, useRef } from "react";
import { gsap } from "gsap";

interface Props {
  kicker: string;
  title: string;
  summary: string;
  /** when false: animated gradient placeholder (no media yet) */
  ready: boolean;
  mp4: string;
  webm: string;
  poster: string;
  alt: string;
}

export function SectionHero({
  kicker, title, summary, ready, mp4, webm, poster, alt,
}: Props) {
  const textRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = textRef.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const items = el.querySelectorAll("[data-hero-item]");
    gsap.fromTo(
      items,
      { y: 24, opacity: 0 },
      { y: 0, opacity: 1, duration: 1, stagger: 0.15, ease: "power3.out", delay: 0.2 },
    );
  }, []);

  const reduce =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  return (
    <section className="relative h-[70vh] min-h-[460px] w-full overflow-hidden bg-bark">
      {ready && !reduce ? (
        <video
          className="absolute inset-0 h-full w-full object-cover"
          autoPlay muted loop playsInline poster={poster} aria-label={alt}
        >
          <source src={webm} type="video/webm" />
          <source src={mp4} type="video/mp4" />
        </video>
      ) : ready ? (
        // reduced motion: poster only
        // eslint-disable-next-line @next/next/no-img-element
        <img src={poster} alt={alt} className="absolute inset-0 h-full w-full object-cover" />
      ) : (
        <div className="absolute inset-0 bg-gradient-to-br from-bark via-soil to-leaf-dry animate-[pulse_6s_ease-in-out_infinite]" />
      )}

      <div className="absolute inset-0 bg-gradient-to-t from-bark/85 via-bark/30 to-transparent" />

      <div
        ref={textRef}
        className="container-wide relative z-10 flex h-full flex-col justify-end pb-14 md:pb-20"
      >
        <p data-hero-item className="font-sans text-xs uppercase tracking-[0.3em] text-sepia/80 mb-3">
          {kicker}
        </p>
        <h1 data-hero-item className="font-serif text-5xl md:text-7xl text-sepia-light leading-[1.05] mb-4 max-w-3xl">
          {title}
        </h1>
        <p data-hero-item className="font-serif text-lg md:text-2xl text-sepia/90 max-w-2xl leading-relaxed">
          {summary}
        </p>
      </div>
    </section>
  );
}
```

- [ ] **Step 2: Type-check + commit**

```bash
pnpm exec tsc --noEmit
git add components/sections/SectionHero.tsx
git commit -m "feat(monografija): cinematic hero (video/poster/gradient fallback)"
```

## Task 6: SectionBlocks renderer

**Files:**
- Create: `components/sections/SectionBlocks.tsx`

- [ ] **Step 1: Write it**

```tsx
// components/sections/SectionBlocks.tsx
import type { Block } from "@/content/sections/types";
import { Reveal } from "./Reveal";

export function SectionBlocks({ blocks }: { blocks: Block[] }) {
  return (
    <div className="mx-auto max-w-2xl">
      {blocks.map((b, i) => (
        <Reveal key={i} className="mb-8">
          {render(b)}
        </Reveal>
      ))}
    </div>
  );
}

function render(b: Block) {
  switch (b.kind) {
    case "heading":
      return <h2 className="font-serif text-3xl md:text-4xl text-bark mt-6 mb-2">{b.text}</h2>;
    case "paragraph":
      return <p className="font-serif text-lg md:text-xl text-bark/85 leading-relaxed">{b.text}</p>;
    case "pullquote":
      return (
        <blockquote className="border-l-2 border-ember pl-6 my-4">
          <p className="font-serif italic text-2xl text-bark/90 leading-snug">{b.text}</p>
          {b.cite && <cite className="font-sans text-sm text-bark/50 not-italic">— {b.cite}</cite>}
        </blockquote>
      );
    case "list":
      const List = b.ordered ? "ol" : "ul";
      return (
        <List className={`font-serif text-lg text-bark/85 leading-relaxed pl-6 ${b.ordered ? "list-decimal" : "list-disc"}`}>
          {b.items.map((it, i) => <li key={i} className="mb-1">{it}</li>)}
        </List>
      );
    case "stat":
      return (
        <div className="text-center py-4">
          <div className="font-serif text-5xl text-ember">{b.value}</div>
          <div className="font-sans text-sm uppercase tracking-wider text-bark/60 mt-1">{b.label}</div>
        </div>
      );
  }
}
```

- [ ] **Step 2: Type-check + commit**

```bash
pnpm exec tsc --noEmit
git add components/sections/SectionBlocks.tsx
git commit -m "feat(monografija): block renderer"
```

## Task 7: Section route `[slug]`

**Files:**
- Create: `app/monografija/[slug]/page.tsx`

- [ ] **Step 1: Write it**

```tsx
// app/monografija/[slug]/page.tsx
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import {
  sectionBySlug, sections, isMediaReady, heroPaths, childrenOf,
} from "@/content/sections/registry";
import { SectionHero } from "@/components/sections/SectionHero";
import { SectionBlocks } from "@/components/sections/SectionBlocks";
import { Reveal } from "@/components/sections/Reveal";

export function generateStaticParams() {
  return sections.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata(
  { params }: { params: Promise<{ slug: string }> },
): Promise<Metadata> {
  const { slug } = await params;
  const s = sectionBySlug.get(slug);
  if (!s) return {};
  return {
    title: s.title,
    description: s.summary,
    openGraph: isMediaReady(slug)
      ? { images: [heroPaths(slug).poster] }
      : undefined,
  };
}

export default async function SectionPageRoute(
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const s = sectionBySlug.get(slug);
  if (!s) notFound();

  const paths = heroPaths(slug);
  const kids = childrenOf(slug);

  return (
    <article>
      <SectionHero
        kicker={s.kicker}
        title={s.title}
        summary={s.summary}
        ready={isMediaReady(slug)}
        mp4={paths.mp4}
        webm={paths.webm}
        poster={paths.poster}
        alt={s.hero.alt}
      />

      <div className="container-wide py-16 md:py-24 grain">
        <SectionBlocks blocks={s.blocks} />

        {s.links?.length ? (
          <div className="mx-auto max-w-2xl mt-10 flex flex-wrap gap-4">
            {s.links.map((l) => (
              <Link key={l.href} href={l.href}
                className="font-sans text-sm uppercase tracking-wider text-ember hover:text-bark transition-colors">
                {l.label}
              </Link>
            ))}
          </div>
        ) : null}

        {kids.length ? (
          <div className="mx-auto max-w-2xl mt-16 border-t border-bark/15 pt-10">
            <p className="font-sans text-xs uppercase tracking-[0.3em] text-bark/50 mb-6">У овом делу</p>
            <div className="grid gap-4">
              {kids.map((k) => (
                <Reveal key={k.slug}>
                  <Link href={`/monografija/${k.slug}`}
                    className="group block border border-bark/15 rounded-sm p-5 hover:border-ember/50 transition-colors">
                    <span className="font-sans text-xs uppercase tracking-wider text-bark/50">{k.kicker}</span>
                    <h3 className="font-serif text-2xl text-bark group-hover:text-ember transition-colors">{k.title}</h3>
                    <p className="font-serif text-bark/70 mt-1">{k.summary}</p>
                  </Link>
                </Reveal>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </article>
  );
}
```

- [ ] **Step 2: Verify route renders**

Run: `pnpm dev` then `curl -s -o /dev/null -w "%{http_code}" http://localhost:3000/monografija/opste-odlike`
Expected: `200`

- [ ] **Step 3: Type-check + commit**

```bash
pnpm exec tsc --noEmit
git add app/monografija/[slug]/page.tsx
git commit -m "feat(monografija): section [slug] route"
```

## Task 8: Index route + TOC

**Files:**
- Create: `components/sections/SectionTOC.tsx`
- Create: `app/monografija/page.tsx`

- [ ] **Step 1: Write the TOC**

```tsx
// components/sections/SectionTOC.tsx
import Link from "next/link";
import { topLevelSections, childrenOf } from "@/content/sections/registry";
import { Reveal } from "./Reveal";

export function SectionTOC() {
  return (
    <div className="mx-auto max-w-3xl grid gap-6">
      {topLevelSections.map((s, i) => {
        const kids = childrenOf(s.slug);
        return (
          <Reveal key={s.slug} delay={i * 60}>
            <Link href={`/monografija/${s.slug}`}
              className="group block border-b border-bark/15 pb-5 hover:border-ember/50 transition-colors">
              <span className="font-sans text-xs uppercase tracking-[0.3em] text-bark/50">{s.kicker}</span>
              <h2 className="font-serif text-3xl md:text-4xl text-bark group-hover:text-ember transition-colors">{s.title}</h2>
              <p className="font-serif text-lg text-bark/70 mt-1">{s.summary}</p>
            </Link>
            {kids.length ? (
              <div className="pl-5 mt-3 flex flex-wrap gap-x-6 gap-y-1">
                {kids.map((k) => (
                  <Link key={k.slug} href={`/monografija/${k.slug}`}
                    className="font-sans text-sm text-bark/55 hover:text-ember transition-colors">
                    {k.title}
                  </Link>
                ))}
              </div>
            ) : null}
          </Reveal>
        );
      })}
    </div>
  );
}
```

- [ ] **Step 2: Write the index page**

```tsx
// app/monografija/page.tsx
import type { Metadata } from "next";
import { SectionHero } from "@/components/sections/SectionHero";
import { SectionBlocks } from "@/components/sections/SectionBlocks";
import { SectionTOC } from "@/components/sections/SectionTOC";
import { indexHero, indexIntro } from "@/content/sections/_index";
import { isMediaReady, heroPaths } from "@/content/sections/registry";

export const metadata: Metadata = {
  title: "Монографија",
  description: "Монографија Сушице код Грачанице — део по део, са анимираним уводима.",
};

export default function MonografijaIndex() {
  const ready = isMediaReady("_index");
  const paths = heroPaths("_index");
  return (
    <div>
      <SectionHero
        kicker="Монографија"
        title="Сушица код Грачанице"
        summary="Хроника једног косовског села — део по део."
        ready={ready} mp4={paths.mp4} webm={paths.webm} poster={paths.poster}
        alt={indexHero.alt}
      />
      <div className="container-wide py-16 md:py-24 grain">
        <SectionBlocks blocks={indexIntro} />
        <div className="mt-14">
          <SectionTOC />
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Verify + commit**

Run: `curl -s -o /dev/null -w "%{http_code}" http://localhost:3000/monografija`
Expected: `200`
```bash
pnpm exec tsc --noEmit
git add app/monografija/page.tsx components/sections/SectionTOC.tsx
git commit -m "feat(monografija): index route + animated TOC"
```

## Task 9: Navigation + homepage CTA

**Files:**
- Modify: `components/ui/SiteHeader.tsx` (NAV_LINKS array)
- Modify: `app/page.tsx`

- [ ] **Step 1: Add nav link**

In `components/ui/SiteHeader.tsx`, change `NAV_LINKS` to insert Монографија after Историја:

```ts
const NAV_LINKS = [
  { href: "/", label: "Почетна" },
  { href: "/o-selu", label: "О селу" },
  { href: "/istorija", label: "Историја" },
  { href: "/monografija", label: "Монографија" },
  { href: "/porodice", label: "Породице" },
];
```

- [ ] **Step 2: Add homepage CTA**

In `app/page.tsx`, locate the CTA/links block (the existing buttons linking to `/istorija` or `/porodice`) and add a link to `/monografija` labeled `Монографија` matching the existing button styling in that block. Read the surrounding markup first and mirror its exact classes.

- [ ] **Step 3: Verify + commit**

Run: `pnpm exec tsc --noEmit` then load `http://localhost:3000` in a browser — confirm the Монографија nav link appears and routes to the index.
```bash
git add components/ui/SiteHeader.tsx app/page.tsx
git commit -m "feat(monografija): nav link + homepage CTA"
```

## Task 10: Phase 1 browser verification

- [ ] **Step 1: Full type-check + section validation**

Run:
```bash
pnpm exec tsc --noEmit
pnpm tsx scripts/check-sections.ts
```
Expected: clean; `✓ 11 sections valid`.

- [ ] **Step 2: Browser pass**

With `pnpm dev` running, open in a browser:
- `/monografija` — gradient hero animates, TOC reveals on scroll, links work.
- `/monografija/selo-susica` — gradient hero, child cards (Школа/Обичаји/…) render.
- `/monografija/opste-odlike` — renders 200, no console errors.
Confirm no console errors in any.

- [ ] **Step 3: Commit (if any fixes were needed)**

```bash
git add -A && git commit -m "fix(monografija): phase 1 browser pass"
```

---

# Phase 2 — Content (per-section agents fill modules)

## Task 11: Section→OCR range map

**Files:**
- Create: `scripts/section-ranges.ts`

- [ ] **Step 1: Write the map** (starting ranges from heading clustering; the executing agent confirms boundaries by skimming `pdf-extract/text/` — OCR page numbers ≠ book pages and running-header headings repeat)

```ts
// scripts/section-ranges.ts
// Primary OCR half-page file ranges per section (in pdf-extract/text/).
// Inclusive ranges by page number; both -L and -R halves are read.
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
```

- [ ] **Step 2: Commit**

```bash
git add scripts/section-ranges.ts
git commit -m "feat(monografija): section→OCR range map"
```

## Task 12: Run per-section content agents

This task is performed by the orchestrator using the **Agent tool** (one subagent per slug, dispatched in parallel — the user explicitly requested per-section agents). Do NOT write the content by hand.

- [ ] **Step 1: For each slug in `sectionRanges`, dispatch a subagent with this prompt** (substitute `{slug}`, `{title}`, `{from}`, `{to}`, `{note}`):

> You are writing one page of an on-site presentation of the Serbian monograph *Сушица код Грачанице* (Krsta G. Krstić, 1998). Your page: **{title}** (`{slug}`). Source: read ONLY `pdf-extract/text/page-0{from}-L.md` through `page-0{to}-R.md` ({note}). All output prose MUST be Serbian Cyrillic; preserve every diacritic; never romanize. Be faithful to the book — do not invent facts, dates, or names. Where OCR is garbled, omit rather than guess and note it in `confidence`.
>
> Return ONLY structured output matching the schema: `summary` (one vivid Cyrillic sentence), `blocks` (6–12 blocks: headings/paragraphs/pullquote/list/stat — use a `stat` for striking numbers like the 788→414 decline), `heroAlt` (Cyrillic), `imagePrompt` (ENGLISH, Nano Banana 6-component: subject + action + context + composition + lighting + style; period-accurate to a Kosovo Serbian village; photographic/cinematic, NO text or letters in image, no modern artifacts), `motionPrompt` (ENGLISH, subtle motion for a seamless ~5s loop — slow push-in, drifting mist, flickering candlelight; no hard cuts), `sources` (list of page files used), `confidence` (high|medium|low).

Use this JSON Schema for structured output:
```json
{
  "type": "object",
  "required": ["summary","blocks","heroAlt","imagePrompt","motionPrompt","sources","confidence"],
  "properties": {
    "summary": {"type":"string"},
    "blocks": {"type":"array","items":{"type":"object",
      "required":["kind"],
      "properties":{
        "kind":{"enum":["heading","paragraph","pullquote","list","stat"]},
        "text":{"type":"string"},"cite":{"type":"string"},
        "ordered":{"type":"boolean"},"items":{"type":"array","items":{"type":"string"}},
        "value":{"type":"string"},"label":{"type":"string"}}}},
    "heroAlt":{"type":"string"},
    "imagePrompt":{"type":"string"},
    "motionPrompt":{"type":"string"},
    "sources":{"type":"array","items":{"type":"string"}},
    "confidence":{"enum":["high","medium","low"]}
  }
}
```

- [ ] **Step 2: Write each result into its content module**, replacing the stub `summary`, `blocks`, and `hero` fields (`alt`←heroAlt, `imagePrompt`, `motionPrompt`) and `sources`. Keep `slug/part/parent/order/kicker/title/links` as-is. Do the same for `_index` (intro blocks + indexHero prompts) using the `_index` agent.

- [ ] **Step 3: Validate + type-check**

Run:
```bash
pnpm tsx scripts/check-sections.ts
pnpm exec tsc --noEmit
```
Expected: `✓ 11 sections valid`; no TS errors.

- [ ] **Step 4: Manual Cyrillic review** of any module whose agent reported `confidence: "low"` — fix OCR-garbled prose against the source files.

- [ ] **Step 5: Commit**

```bash
git add content/sections/
git commit -m "feat(monografija): real Cyrillic content + media prompts (per-section agents)"
```

## Task 13: Phase 2 browser pass

- [ ] **Step 1:** With `pnpm dev`, open 3–4 section pages and the index; confirm real Cyrillic content renders, reveals fire, no console errors. Hero is still the gradient placeholder (media not generated yet) — expected.
- [ ] **Step 2:** Commit any fixes: `git add -A && git commit -m "fix(monografija): phase 2 content review"`

---

# Phase 3 — Media (Higgsfield CLI: images → videos)

> **Prerequisite:** the user runs `! higgsfield auth login` in the session (device-code OAuth; no API key). Also requires `ffmpeg` (`brew install ffmpeg`) and the Higgsfield CLI installed (`higgsfield --version` must work). Confirm exact `generate`/model flags with `higgsfield generate --help` and `higgsfield model list` before running — adjust the command builders in the script to match.

## Task 14: Media generation script

**Files:**
- Create: `scripts/generate-section-media.ts`

- [ ] **Step 1: Verify the CLI is ready**

Run:
```bash
higgsfield --version && higgsfield account balance && higgsfield model list
```
Expected: version prints, a positive credit balance, and a model list including a Nano Banana image model and at least one image-to-video model (Veo/Kling/Seedance). Note the exact model identifiers — they feed `IMAGE_MODEL` / `VIDEO_MODEL` below.

- [ ] **Step 2: Write the script** (idempotent; skips slugs already in the manifest or with existing assets; logs estimated cost before each job)

```ts
// scripts/generate-section-media.ts
// Generate hero image (Nano Banana) + image-to-video (best model) per section
// via the Higgsfield CLI. Idempotent. Run AFTER `higgsfield auth login`.
// Usage: pnpm tsx scripts/generate-section-media.ts [slug ...]
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { sections } from "../content/sections/registry";
import { indexHero } from "../content/sections/_index";

const IMAGE_MODEL = process.env.HF_IMAGE_MODEL || "nano-banana";
const VIDEO_MODEL = process.env.HF_VIDEO_MODEL || "veo"; // confirm via `higgsfield model list`
const ROOT = process.cwd();
const WORK = join(ROOT, "pdf-extract", "section-media"); // gitignored working dir
const PUBLIC = join(ROOT, "public", "sections");
const MANIFEST = join(ROOT, "content", "sections", "media-manifest.json");

mkdirSync(WORK, { recursive: true });

function hf(args: string[]): string {
  return execFileSync("higgsfield", args, { encoding: "utf-8" });
}

type Job = { slug: string; imagePrompt: string; motionPrompt: string };
const jobs: Job[] = [
  { slug: "_index", imagePrompt: indexHero.imagePrompt, motionPrompt: indexHero.motionPrompt },
  ...sections.map((s) => ({
    slug: s.slug, imagePrompt: s.hero.imagePrompt, motionPrompt: s.hero.motionPrompt,
  })),
];

const only = process.argv.slice(2);
const selected = only.length ? jobs.filter((j) => only.includes(j.slug)) : jobs;

const ready = new Set<string>(JSON.parse(readFileSync(MANIFEST, "utf-8")).ready);

for (const j of selected) {
  const outDir = join(PUBLIC, j.slug);
  const poster = join(outDir, "hero-poster.webp");
  const mp4 = join(outDir, "hero.mp4");
  if (existsSync(poster) && existsSync(mp4)) {
    console.log(`✓ ${j.slug}: already generated, skipping`);
    ready.add(j.slug);
    continue;
  }
  if (j.imagePrompt.startsWith("TODO")) {
    console.log(`⚠ ${j.slug}: prompt not filled (run Phase 2), skipping`);
    continue;
  }
  mkdirSync(outDir, { recursive: true });
  const rawImg = join(WORK, `${j.slug}.png`);
  const rawVid = join(WORK, `${j.slug}.mp4`);

  // 1) Image (Nano Banana)
  console.log(`→ ${j.slug}: generating image…`);
  hf(["generate", "--model", IMAGE_MODEL, "--prompt", j.imagePrompt,
      "--aspect", "16:9", "--output", rawImg]);

  // 2) Poster from the source image
  await sharp(rawImg).resize(1600).webp({ quality: 80 }).toFile(poster);

  // 3) Image-to-video (best model), 5s
  console.log(`→ ${j.slug}: generating video…`);
  hf(["generate", "--model", VIDEO_MODEL, "--image", rawImg,
      "--prompt", j.motionPrompt, "--duration", "5", "--output", rawVid]);

  // 4) Web-optimize to mp4 (+webm) if ffmpeg present, else copy
  try {
    execFileSync("ffmpeg", ["-y", "-i", rawVid, "-an", "-movflags", "+faststart",
      "-vf", "scale=1280:-2", "-c:v", "libx264", "-crf", "26", mp4]);
    execFileSync("ffmpeg", ["-y", "-i", rawVid, "-an",
      "-vf", "scale=1280:-2", "-c:v", "libvpx-vp9", "-crf", "34", "-b:v", "0",
      join(outDir, "hero.webm")]);
  } catch {
    execFileSync("cp", [rawVid, mp4]);
    console.log(`  (ffmpeg missing — copied raw mp4 for ${j.slug})`);
  }

  ready.add(j.slug);
  writeFileSync(MANIFEST, JSON.stringify({ ready: [...ready].sort() }, null, 2) + "\n");
  console.log(`✓ ${j.slug}: done`);
}

console.log("All requested section media generated.");
```

- [ ] **Step 3: Gitignore the working dir**

Add to `.gitignore` (under the pdf-extract block):
```
pdf-extract/section-media/
```
(Note: `pdf-extract/` is already ignored, so this is documentation only — but add `public/sections/` is NOT ignored; final assets there ARE committed.)

- [ ] **Step 4: Add an npm script**

In `package.json` scripts, add:
```json
"gen:section-media": "tsx scripts/generate-section-media.ts"
```

- [ ] **Step 5: Commit the script (before running)**

```bash
pnpm exec tsc --noEmit
git add scripts/generate-section-media.ts package.json .gitignore
git commit -m "feat(monografija): Higgsfield media generation script"
```

## Task 15: Generate media (one slug first, then the rest)

- [ ] **Step 1: Smoke-test on one cheap slug**

Run: `pnpm gen:section-media opste-odlike`
Expected: `public/sections/opste-odlike/hero-poster.webp` and `hero.mp4` exist; `media-manifest.json` now lists `opste-odlike`.

- [ ] **Step 2: Browser-verify the one clip**

With `pnpm dev`, open `/monografija/opste-odlike`: hero now plays the muted looping video; toggle OS reduced-motion and reload → poster shows instead. If the loop seams are jarring, note it for Task 16.

- [ ] **Step 3: Generate the remaining slugs**

Run: `pnpm gen:section-media` (idempotent — skips opste-odlike).
Expected: all 12 slugs end up in `media-manifest.json`; `public/sections/*/hero.mp4` + posters exist.

- [ ] **Step 4: Commit assets + manifest**

```bash
git add public/sections content/sections/media-manifest.json
git commit -m "feat(monografija): generate hero images + videos for all sections"
```

## Task 16: Seamless-loop polish (only if needed)

If clips don't loop cleanly (visible jump at loop point):

- [ ] **Step 1:** In `scripts/generate-section-media.ts`, change the mp4 ffmpeg step to ping-pong (forward+reverse) for a seamless loop:

```ts
execFileSync("ffmpeg", ["-y", "-i", rawVid, "-an", "-movflags", "+faststart",
  "-vf", "scale=1280:-2,split[a][b];[b]reverse[r];[a][r]concat=n=2:v=1",
  "-c:v", "libx264", "-crf", "26", mp4]);
```

- [ ] **Step 2:** Delete affected `public/sections/<slug>/hero.mp4`, re-run `pnpm gen:section-media <slug>`, re-verify in browser.
- [ ] **Step 3:** Commit: `git add public/sections scripts && git commit -m "fix(monografija): seamless ping-pong hero loops"`

---

# Phase 4 — Finalize

## Task 17: Docs + final verification

**Files:**
- Modify: `docs/CHANGELOG.md`, `docs/BUGS.md` (if any bug surfaced)

- [ ] **Step 1: Log the feature** — append to `docs/CHANGELOG.md`:

```markdown
## 2026-05-29 — /monografija cinematic section pages
12 pages (5 book parts + Део 2 deep-dives + Прилози). Static content modules
(content/sections/), dynamic route app/monografija/[slug], muted auto-looping
AI hero videos generated via per-section agents + Higgsfield CLI (Nano Banana →
image-to-video). Media tracked by media-manifest.json; pages degrade to
gradient/poster when media absent.
Files: content/sections/*, components/sections/*, app/monografija/*,
scripts/{section-ranges,check-sections,generate-section-media}.ts, SiteHeader.
Open Qs: narrated-video variant deferred; loop seam handling per slug.
```

- [ ] **Step 2: Full verification**

Run:
```bash
pnpm exec tsc --noEmit
pnpm tsx scripts/check-sections.ts
pnpm build
```
Expected: type-check clean, registry valid, production build succeeds (all 12 static params render).

- [ ] **Step 3: Final browser pass** — every page: hero plays muted+loops, content reveals, nav link + homepage CTA work, no console errors. Reduced-motion shows posters.

- [ ] **Step 4: Commit**

```bash
git add docs/CHANGELOG.md docs/BUGS.md
git commit -m "docs(monografija): changelog + final verification"
```

## Task 18: Deploy (optional, on request)

- [ ] **Step 1:** `pnpm exec vercel deploy --prod --yes` (only when the user asks to ship). Verify `/monografija` loads on the live URL and a couple of hero videos play.

---

## Self-review notes (author)

- **Spec coverage:** every §3 page → Task 2 row + Task 12 agent; §4.1 types → Task 1; §4.2 routes → Tasks 7–8; §4.3 components → Tasks 4–6, 8; §4.4 assets → Tasks 14–15; §4.5 nav → Task 9; §5 pipeline → Tasks 11–15; §6 error handling → SectionHero fallbacks (Task 5) + idempotent script (Task 14) + low-confidence review (Task 12 Step 4); §7 testing → Tasks 10, 13, 17; §8 phasing → the four phases; §9 YAGNI honored (no DB/MDX/narration).
- **Manifest `_index`:** index hero uses slug `_index`; `heroPaths("_index")` and `isMediaReady("_index")` are valid (string key); media script includes `_index` job. Consistent across Tasks 3, 8, 14.
- **Names consistent:** `isMediaReady`, `heroPaths`, `childrenOf`, `topLevelSections`, `sectionBySlug`, `sections` used identically in registry (Task 3) and all consumers (Tasks 7, 8, 14).
- **Placeholders:** prompt fields intentionally seeded `"TODO-phase2"` and guarded by the media script (skips `TODO`-prefixed prompts) — these are runtime guards, not plan gaps.
