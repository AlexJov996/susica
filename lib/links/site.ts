import { cache } from "react";
import { hrefFor, loadCollection, renderMarkdown } from "@/lib/content/load";
import { isEnabled, linkableCollections } from "@/lib/content/routes";
import { resolveSpomenName } from "@/lib/content/spomen";
import type { BasePage, Collection, Licnost, SpomenGrupa } from "@/lib/content/types";
import { loadPeopleIndex } from "@/lib/data/people";
import { autolink, resolveTarget, translateWikilinks } from "./autolink";
import { computeBacklinks, type PageRef, type RenderedPage } from "./backlinks";
import { buildRegistry, type Registry, type RegistryInput } from "./registry";

export type { RenderedPage } from "./backlinks";

export interface Site {
  registry: Registry;
  pages: Map<string, RenderedPage>;
  backlinks: Map<string, PageRef[]>;
}

export const COLLECTIONS: Collection[] = ["letopis", "atar", "crkva", "zivot", "ljudi", "spomen", "dokumenti", "brojevi"];

/** Registry, rendered pages and backlinks from people + wiki pages. Pure, so it is testable without a database. */
export function assembleSite(people: Omit<RegistryInput, "pages">, pages: BasePage[], { linkPeople = isEnabled("/loze") }: { linkPeople?: boolean } = {}): Site {
  const registry = buildRegistry({ ...people, pages }, { linkPeople });
  const rendered = pages.map((p): RenderedPage => {
    const key = `${p.collection}:${p.slug}`;
    const wiki = translateWikilinks(p.bodyMd, registry);
    // a document's names were never matched against the trees, so only a hand-written [[kuca/slug]] leads to a person
    const linked = autolink(renderMarkdown(wiki.md), { registry, selfKey: key, people: p.collection !== "dokumenti" });
    // explicit links written as markdown or wikilinks count as outgoing links too
    const explicit = [...linked.html.matchAll(/<a href="([^"]+)"/g)]
      .map((m) => registry.entities.find((e) => e.href === m[1])?.key)
      .filter((k): k is string => !!k && k !== key);
    return { ...p, key, html: linked.html, links: [...new Set([...linked.links, ...explicit, ...frontmatterLinks(p, registry)])], unresolved: wiki.unresolved, ambiguous: linked.ambiguous };
  });
  const backlinks = computeBacklinks(rendered);
  // a tree person a personality claims is named in text through the personality: its mentions are the person's too
  for (const p of pages) {
    const person = p.collection === "ljudi" ? (p as Licnost).person : undefined;
    if (!person) continue;
    const key = `person:${person}`;
    const own = backlinks.get(key) ?? [];
    const via = (backlinks.get(`ljudi:${p.slug}`) ?? []).filter((r) => !own.some((o) => o.href === r.href));
    if (via.length) backlinks.set(key, [...own, ...via]);
  }
  return { registry, pages: new Map(rendered.map((p) => [p.key, p])), backlinks };
}

/**
 * People a page names in its frontmatter rather than its text: a personality's tree person, and the names on a
 * memorial list (the person, or the house when only the surname leads anywhere). They count as outgoing links,
 * so the person page shows the page under „Помиње се у“.
 */
export function frontmatterLinks(page: BasePage, registry: Registry): string[] {
  if (page.collection === "ljudi" && (page as Licnost).person) return [`person:${(page as Licnost).person}`];
  if (page.collection !== "spomen") return [];
  return ((page as SpomenGrupa).names ?? []).flatMap((n) => {
    if (n.ref) return [`person:${n.ref}`];
    const { href } = resolveSpomenName(n, registry);
    const house = href && registry.entities.find((e) => e.kind === "family" && e.href === href);
    return house ? [house.key] : [];
  });
}

/** Markdown outside the collections (the glossary, the books page) through the same wikilink and autolink pipeline. */
export function renderInSite(md: string, site: Site, selfKey?: string): { html: string; links: string[]; unresolved: { text: string }[] } {
  const wiki = translateWikilinks(md, site.registry);
  const linked = autolink(renderMarkdown(wiki.md), { registry: site.registry, selfKey });
  return { html: linked.html, links: linked.links, unresolved: wiki.unresolved };
}

/** The whole site, read now (no memo): what an approval checks with a draft in place. */
export async function buildSite(): Promise<Site> {
  const [people, ...collections] = await Promise.all([loadPeopleIndex(), ...linkableCollections().map((c) => loadCollection(c))]);
  return assembleSite(people, collections.flat());
}

/** The whole site, read once per build/request. */
export const getSite = cache(buildSite);

/** A collection in reading order: by `order`, except places, which go by the Serbian alphabet (spec §6.2). */
export function collectionPages(site: Site, collection: Collection): RenderedPage[] {
  const pages = [...site.pages.values()].filter((p) => p.collection === collection);
  if (collection === "atar") return pages.sort((a, b) => a.title.localeCompare(b.title, "sr-Cyrl"));
  return pages.sort((a, b) => (a.order ?? 1e9) - (b.order ?? 1e9) || a.slug.localeCompare(b.slug));
}

export function neighbours(page: RenderedPage, site: Site): { prev?: RenderedPage; next?: RenderedPage } {
  const list = collectionPages(site, page.collection);
  const i = list.findIndex((p) => p.key === page.key);
  return { prev: list[i - 1], next: list[i + 1] };
}

export type KudaDaljeItem = { href: string; title: string; why: "prethodna" | "sledeca" | "iz-teksta" | "vidi-i"; hero?: string; /** overrides the label the reason gives */ label?: string };

/** Up to three ways on from a page (spec §6.4): the next (or previous) page, one thing named in the text, one related page. */
export function kudaDalje(page: RenderedPage, site: Site): KudaDaljeItem[] {
  const out: KudaDaljeItem[] = [];
  const heroByHref = new Map([...site.pages.values()].filter((p) => p.hero).map((p) => [hrefFor(p.collection, p.slug), p.hero!]));
  const add = (item: KudaDaljeItem) => {
    const hero = heroByHref.get(item.href);
    if (out.length < 3 && !out.some((o) => o.href === item.href)) out.push(hero ? { ...item, hero } : item);
  };
  const { prev, next } = neighbours(page, site);
  if (next) add({ href: hrefFor(next.collection, next.slug), title: next.title, why: "sledeca" });
  else if (prev) add({ href: hrefFor(prev.collection, prev.slug), title: prev.title, why: "prethodna" });
  const fromText = page.links.map((k) => site.registry.byKey(k)).find((e) => e && !out.some((o) => o.href === e.href));
  if (fromText) add({ href: fromText.href, title: fromText.title, why: "iz-teksta" });
  for (const r of page.related ?? []) {
    const e = resolveTarget(r, site.registry);
    if (e) {
      add({ href: e.href, title: e.title, why: "vidi-i" });
      break;
    }
  }
  return out;
}

/** The places a page names in its frontmatter that have a page of their own, for „Где“. */
export function placesOf(slugs: string[] | undefined, site: Site): { slug: string; title: string }[] {
  return (slugs ?? []).flatMap((slug) => {
    const p = site.pages.get(`atar:${slug}`);
    return p ? [{ slug, title: p.title }] : [];
  });
}
