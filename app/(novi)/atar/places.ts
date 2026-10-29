import type { MapPlace } from "@/components/atar/AtarMap";
import type { Mesto } from "@/lib/content/types";
import { collectionPages, type RenderedPage, type Site } from "@/lib/links/site";

export const asMesto = (p: RenderedPage) => p as unknown as Mesto & RenderedPage;

/** The places of the site as map points, by the Serbian alphabet. */
export function mapPlaces(site: Site): MapPlace[] {
  return collectionPages(site, "atar").map((p) => {
    const m = asMesto(p);
    return { slug: m.slug, title: m.title, kind: m.kind, coords: m.coords, approx: m.approx, href: `/atar/${m.slug}` };
  });
}
