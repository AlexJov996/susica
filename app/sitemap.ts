import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/content/meta";
import { ENABLED_ROUTES } from "@/lib/content/routes";
import { loadHouses } from "@/lib/data/houses";
import { getSite } from "@/lib/links/site";

/** Every address of the site: sections, pages with an address of their own (not the anchors of /spomen, /brojevi), houses, people. */
export async function siteUrls({ houses }: { houses?: { slug: string; people: { slug: string }[] }[] } = {}): Promise<string[]> {
  const [site, all] = await Promise.all([getSite(), houses ?? loadHouses()]);
  const pages = [...site.pages.values()].map((p) => `/${p.collection}/${p.slug}`).filter((href) => !/^\/(spomen|brojevi)\//.test(href));
  const tree = all.flatMap((h) => [`/loze/${h.slug}`, ...h.people.map((p) => `/loze/${h.slug}/${p.slug}`)]);
  return [...new Set([...ENABLED_ROUTES, ...pages, ...tree])];
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  return (await siteUrls()).map((path) => ({ url: `${SITE_URL}${path === "/" ? "" : path}` }));
}
