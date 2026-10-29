import type { Site } from "@/lib/links/site";
import { photoEmbeds } from "./embeds";
import { hrefFor } from "./load";
import type { PhotoMeta } from "./photos";

/** The parts of the books the photos come from, in reading order (titles as the books give them). */
const GROUPS: { key: string; title: string; match: RegExp }[] = [
  { key: "1", title: "Географске, историјске и етничке карактеристике", match: /Јевтић 2020, део 1/ },
  { key: "2", title: "Између прошлости и садашњости", match: /Јевтић 2020, део 2/ },
  { key: "3", title: "Векови сјаја и таме сушичке цркве", match: /Јевтић 2020, део 3/ },
  { key: "4", title: "Нови сјај новостаре цркве", match: /Јевтић 2020, део 4/ },
  { key: "5", title: "Фото-прилог", match: /фото-прилог/ },
  { key: "krstic", title: "Из књиге Крсте Г. Крстића", match: /Крстић 1998/ },
];

export const NO_CAPTION = "Јевтић 2020, фото-прилог";

export type GalleryPhoto = PhotoMeta & { usedIn: { href: string; title: string }[] };

/** Every published photo by the part of the book it comes from, each with the pages that show it (hero or embed). */
export function galleryGroups(site: Site, photos: Map<string, PhotoMeta>): { key: string; title: string; photos: GalleryPhoto[] }[] {
  const usedIn = new Map<string, { href: string; title: string }[]>();
  for (const p of site.pages.values()) {
    const files = new Set([...(p.hero ? [p.hero] : []), ...photoEmbeds(p.bodyMd)]);
    for (const f of files) usedIn.set(f, [...(usedIn.get(f) ?? []), { href: hrefFor(p.collection, p.slug), title: p.title }]);
  }
  const shown = [...photos.values()].filter((m) => !m.skip);
  return GROUPS.map((g) => ({
    key: g.key,
    title: g.title,
    photos: shown.filter((m) => g.match.test(m.source)).map((m) => ({ ...m, caption: m.caption || NO_CAPTION, usedIn: usedIn.get(m.file) ?? [] })),
  })).filter((g) => g.photos.length > 0);
}
