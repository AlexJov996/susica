import { AsyncLocalStorage } from "node:async_hooks";
import { readdir, readFile } from "node:fs/promises";
import { basename, dirname, isAbsolute, join } from "node:path";
import { cache } from "react";

/**
 * Draft texts that stand in for wiki files: path → new text, or null for a file the draft deletes.
 * A relative key is relative to the repo root (`wiki/zivot/skola.md`); an absolute key is used as is.
 */
export type Overlay = Map<string, string | null>;
/** Pictures of the draft, by register name (`admin/…webp`): where to fetch them and their size. */
export type ImageOverlay = Map<string, { src: string; width: number; height: number }>;
/** What a preview puts over the deployed site: files, and pictures not yet under public/. */
export type PreviewOverlay = { files: Overlay; images: ImageOverlay };

const none = (): PreviewOverlay => ({ files: new Map(), images: new Map() });
// a bare map is files only (the 6a shape, still used by tests and scripts)
const normal = (o: Overlay | PreviewOverlay): PreviewOverlay => (o instanceof Map ? { files: o, images: new Map() } : o);

let provider: () => Promise<Overlay | PreviewOverlay> = async () => none();

/** Set by the admin (draft mode) for a request; scripts and the build never set it, so they read the disk. */
export function setOverlayProvider(p: () => Promise<Overlay | PreviewOverlay>): void {
  provider = p;
}

const scoped = new AsyncLocalStorage<PreviewOverlay>();

/** Run `fn` with this overlay, whatever the request's own (approval checks a draft without touching other requests). */
export function withOverlay<T>(o: Overlay | PreviewOverlay, fn: () => Promise<T>): Promise<T> {
  return scoped.run(normal(o), fn);
}

async function current(): Promise<PreviewOverlay> {
  return scoped.getStore() ?? normal(await provider());
}

async function overlay(): Promise<Map<string, string | null>> {
  const o = (await current()).files;
  return new Map([...o].map(([k, v]) => [isAbsolute(k) ? k : join(process.cwd(), k), v]));
}

/** A previewed draft's picture by its register name, or undefined. */
export async function overlayImage(file: string) {
  return (await current()).images.get(file);
}

/** A wiki file's text: the draft's when one overlays it, else the disk's. */
export async function readWikiFile(abs: string): Promise<string> {
  const o = await overlay();
  if (o.has(abs)) {
    const text = o.get(abs);
    if (text === null || text === undefined) throw Object.assign(new Error(`ENOENT: ${abs} (deleted by a draft)`), { code: "ENOENT" });
    return text;
  }
  return readFile(abs, "utf-8");
}

/** File names in a wiki directory, with the files a draft adds and without the ones it deletes. */
export async function listWikiDir(abs: string): Promise<string[]> {
  const o = await overlay();
  const added = [...o].filter(([k, v]) => v !== null && dirname(k) === abs).map(([k]) => basename(k));
  let names: string[];
  try {
    names = await readdir(abs);
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== "ENOENT" || !added.length) throw e;
    names = [];
  }
  return [...new Set([...names, ...added])].filter((n) => o.get(join(abs, n)) !== null);
}

/**
 * A loader built from wiki files, computed once per request for the published files and once per overlay for a
 * draft: a preview or an approval check sees the draft, and nobody else gets it from a cache.
 */
export function perOverlay<T>(load: () => Promise<T>): () => Promise<T> {
  const disk = cache(load);
  const drafts = new WeakMap<Overlay, Promise<T>>();
  return async () => {
    const files = (await current()).files;
    if (!files.size) return disk();
    let p = drafts.get(files);
    if (!p) drafts.set(files, (p = load()));
    return p;
  };
}
