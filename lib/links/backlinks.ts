import { hrefFor } from "@/lib/content/load";
import type { BasePage } from "@/lib/content/types";
import type { AutolinkResult } from "./autolink";

export interface RenderedPage extends BasePage {
  key: string;
  html: string;
  links: string[];
  unresolved: { text: string }[];
  ambiguous: AutolinkResult["ambiguous"];
}

export interface PageRef {
  href: string;
  title: string;
  collection: string;
}

/** Entity key → the pages whose text links to it ("Помиње се у", spec §6.2). */
export function computeBacklinks(pages: RenderedPage[]): Map<string, PageRef[]> {
  const out = new Map<string, PageRef[]>();
  for (const page of pages) {
    const ref = { href: hrefFor(page.collection, page.slug), title: page.title, collection: page.collection };
    for (const key of new Set(page.links)) {
      if (key === page.key) continue;
      out.set(key, [...(out.get(key) ?? []), ref]);
    }
  }
  return out;
}
