import type { Site } from "@/lib/links/site";
import { photoEmbeds } from "./embeds";
import { hrefFor } from "./load";
import type { PhotoMeta } from "./photos";
import type { Dokument } from "./types";

/** The parts of the books the photos come from, in reading order (titles as the books give them). */
const GROUPS: { key: string; title: string; match: RegExp }[] = [
  { key: "1", title: "Географске, историјске и етничке карактеристике", match: /Јевтић 2020, део 1/ },
  { key: "2", title: "Између прошлости и садашњости", match: /Јевтић 2020, део 2/ },
  { key: "3", title: "Векови сјаја и таме сушичке цркве", match: /Јевтић 2020, део 3/ },
  { key: "4", title: "Нови сјај новостаре цркве", match: /Јевтић 2020, део 4/ },
  { key: "5", title: "Фото-прилог", match: /фото-прилог/ },
  { key: "krstic", title: "Из књиге Крсте Г. Крстића", match: /Крстић 1998/ },
];

export type GalleryPhoto = PhotoMeta & { usedIn: { href: string; title: string }[] };

/**
 * Every published photo by the part of the book it comes from, each with the pages that show it: a page's hero,
 * its embeds, a document's facsimiles, and `extra` uses that live outside the pages (the church intro).
 * A photo without a caption keeps an empty caption; its source line says where it is from.
 */
export function galleryGroups(site: Site, photos: Map<string, PhotoMeta>, extra: { file: string; href: string; title: string }[] = []): { key: string; title: string; photos: GalleryPhoto[] }[] {
  const usedIn = new Map<string, { href: string; title: string }[]>();
  const use = (file: string, href: string, title: string) => {
    const list = usedIn.get(file) ?? [];
    if (!list.some((u) => u.href === href)) usedIn.set(file, [...list, { href, title }]);
  };
  for (const p of site.pages.values()) {
    const d = p as unknown as Dokument;
    const facsimiles = p.collection === "dokumenti" ? [...(d.image ? [d.image] : []), ...(d.images ?? [])] : [];
    for (const f of new Set([...(p.hero ? [p.hero] : []), ...photoEmbeds(p.bodyMd), ...facsimiles])) use(f, hrefFor(p.collection, p.slug), p.title);
  }
  for (const e of extra) use(e.file, e.href, e.title);
  const shown = [...photos.values()].filter((m) => !m.skip);
  return GROUPS.map((g) => ({
    key: g.key,
    title: g.title,
    photos: shown.filter((m) => g.match.test(m.source)).map((m) => ({ ...m, usedIn: usedIn.get(m.file) ?? [] })),
  })).filter((g) => g.photos.length > 0);
}
