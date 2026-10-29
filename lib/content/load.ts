import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import matter from "gray-matter";
import { marked } from "marked";
import type { BasePage, Collection } from "./types";

const WIKI_ROOT = join(process.cwd(), "wiki");

const REQUIRED = ["title", "slug", "summary", "sources"] as const;

export function renderMarkdown(md: string): string {
  return marked.parse(md, { gfm: true, async: false }) as string;
}

export function hrefFor(collection: Collection, slug: string): string {
  return `/${collection}/${slug}`;
}

async function readPage<T extends BasePage>(collection: Collection, file: string): Promise<T> {
  const raw = await readFile(file, "utf-8");
  const { data, content } = matter(raw);
  for (const key of REQUIRED) {
    const v = data[key];
    if (v === undefined || v === null || (Array.isArray(v) && v.length === 0) || v === "") {
      throw new Error(`${file}: frontmatter is missing "${key}"`);
    }
  }
  const bodyMd = content.trim();
  return { ...data, bodyMd, bodyHtml: renderMarkdown(bodyMd), file, collection } as T;
}

/** Every page of a collection, sorted by `order` then `slug`. A missing directory is an empty collection. */
export async function loadCollection<T extends BasePage>(name: Collection, root: string = WIKI_ROOT): Promise<T[]> {
  const dir = join(root, name);
  let files: string[];
  try {
    files = (await readdir(dir)).filter((f) => f.endsWith(".md") && !f.startsWith("_"));
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw e;
  }
  const pages = await Promise.all(files.map((f) => readPage<T>(name, join(dir, f))));
  return pages.sort((a, b) => (a.order ?? 1e9) - (b.order ?? 1e9) || a.slug.localeCompare(b.slug));
}

export async function loadPage<T extends BasePage>(name: Collection, slug: string, root: string = WIKI_ROOT): Promise<T | null> {
  const pages = await loadCollection<T>(name, root);
  return pages.find((p) => p.slug === slug) ?? null;
}
