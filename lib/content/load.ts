import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import matter from "gray-matter";
import { marked } from "marked";
import type { AtarIntro, BasePage, Collection, CrkvaIntro } from "./types";

const WIKI_ROOT = join(process.cwd(), "wiki");

const REQUIRED = ["title", "slug", "summary", "sources"] as const;

export function renderMarkdown(md: string): string {
  return marked.parse(md, { gfm: true, async: false }) as string;
}

export function hrefFor(collection: Collection, slug: string): string {
  // a memorial group is a section of /spomen, not a page
  if (collection === "spomen") return `/spomen#${slug}`;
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
  validate(file, data);
  const bodyMd = content.trim();
  return { ...data, bodyMd, bodyHtml: renderMarkdown(bodyMd), file, collection } as T;
}

const KINDS = ["voda", "brdo", "potez", "objekat"];
const PERSON_REF = /^[a-z0-9-]+\/[a-z0-9-]+$/;
// collections read in a fixed order: two pages may not claim the same place in it
const ORDERED: Collection[] = ["crkva", "zivot", "ljudi", "spomen"];

/** Per-type rules beyond the common fields: a place must sit on the sketch, an act must be one of six. */
function validate(file: string, data: Record<string, unknown>) {
  const fail = (what: string) => {
    throw new Error(`${file}: ${what}`);
  };
  if (data.type === "mesto") {
    if (!KINDS.includes(data.kind as string)) fail(`kind must be one of ${KINDS.join(", ")}, not "${data.kind}"`);
    const c = data.coords;
    if (!Array.isArray(c) || c.length !== 2 || !c.every((v) => typeof v === "number" && v >= 0 && v <= 100)) fail(`coords must be [x, y] in percent (0–100), not ${JSON.stringify(c)}`);
    if (typeof data.approx !== "boolean") fail("approx (true/false) is missing");
  }
  if (data.autolink !== undefined && typeof data.autolink !== "boolean") fail(`autolink must be true or false, not ${JSON.stringify(data.autolink)}`);
  if (["tema", "licnost", "spomen"].includes(data.type as string) && typeof data.order !== "number") fail("order (a number) is missing");
  if (data.type === "licnost") {
    if (!data.role) fail("role is missing");
    if (data.person !== undefined && !PERSON_REF.test(String(data.person))) fail(`person must be kuca/slug, not "${data.person}"`);
  }
  if (data.type === "spomen") {
    if (!data.years) fail("years is missing");
    const names = data.names;
    if (!Array.isArray(names) || names.length === 0) fail("names must list at least one name");
    for (const n of names as Record<string, unknown>[]) {
      if (!n || typeof n.name !== "string" || !n.name) fail(`every entry in names needs a name (${JSON.stringify(n)})`);
      if (n.ref !== undefined && !PERSON_REF.test(String(n.ref))) fail(`ref must be kuca/slug, not "${n.ref}" (${n.name})`);
    }
  }
  if (data.type === "cin") {
    if (![1, 2, 3, 4, 5, 6].includes(data.order as number)) fail(`order must be 1–6, not ${data.order}`);
    if (!data.years) fail("years is missing");
  }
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
  if (ORDERED.includes(name)) {
    const seen = new Map<number, string>();
    for (const p of pages) {
      if (p.order === undefined) continue;
      const taken = seen.get(p.order);
      if (taken) throw new Error(`${p.file}: order ${p.order} is already taken by ${taken}`);
      seen.set(p.order, p.file);
    }
  }
  return pages.sort((a, b) => (a.order ?? 1e9) - (b.order ?? 1e9) || a.slug.localeCompare(b.slug));
}

export async function loadPage<T extends BasePage>(name: Collection, slug: string, root: string = WIKI_ROOT): Promise<T | null> {
  const pages = await loadCollection<T>(name, root);
  return pages.find((p) => p.slug === slug) ?? null;
}

async function readIntro(name: Collection, root: string) {
  const file = join(root, name, `_${name}.md`);
  const { data, content } = matter(await readFile(file, "utf-8"));
  if (!data.summary || !Array.isArray(data.sources) || !data.sources.length) throw new Error(`${file}: summary and sources are required`);
  return { file, data, bodyHtml: renderMarkdown(content.trim()) };
}

/** The land as a whole; every route stop must be a place of the collection. */
export async function loadAtarIntro(root: string = WIKI_ROOT): Promise<AtarIntro> {
  const { file, data, bodyHtml } = await readIntro("atar", root);
  const slugs = new Set((await loadCollection("atar", root)).map((p) => p.slug));
  const route: string[] = data.route ?? [];
  for (const s of route) if (!slugs.has(s)) throw new Error(`${file}: route stop "${s}" is not a place`);
  return { summary: data.summary, sources: data.sources, bodyHtml, route, names: data.names ?? [] };
}

/** The church as a whole: its people and tokens. */
export async function loadCrkvaIntro(root: string = WIKI_ROOT): Promise<CrkvaIntro> {
  const { data, bodyHtml } = await readIntro("crkva", root);
  return { summary: data.summary, sources: data.sources, bodyHtml, hero: data.hero, plan: data.plan ?? [], people: data.people ?? [], tokens: data.tokens ?? [] };
}
