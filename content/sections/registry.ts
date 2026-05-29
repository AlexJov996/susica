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
