import type { Metadata } from "next";

export const SITE_URL = "https://susica.vercel.app";
/** The picture a shared link shows when a page has none of its own: Sušica from Велетин (the cover of Јевтић 2020). */
export const SITE_IMAGE = "/photos/jevtic/1-01.webp";

/** Title, description and the shared-link card of a page (Open Graph replaces the root's, so it is complete here). */
export function pageMetadata(page: { title: string; summary: string; hero?: string }, section?: string): Metadata {
  const title = section ? `${page.title} · ${section}` : page.title;
  const images = [page.hero ? `/photos/${page.hero}` : SITE_IMAGE];
  return {
    title,
    description: page.summary,
    openGraph: { title, description: page.summary, locale: "sr_RS", type: "article", images },
    twitter: { card: "summary_large_image", title, description: page.summary, images },
  };
}
