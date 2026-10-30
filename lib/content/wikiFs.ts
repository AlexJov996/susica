import { AsyncLocalStorage } from "node:async_hooks";
import { readdir, readFile } from "node:fs/promises";
import { basename, dirname, isAbsolute, join } from "node:path";

/**
 * Draft texts that stand in for wiki files: path → new text, or null for a file the draft deletes.
 * A relative key is relative to the repo root (`wiki/zivot/skola.md`); an absolute key is used as is.
 */
export type Overlay = Map<string, string | null>;

let provider: () => Promise<Overlay> = async () => new Map();

/** Set by the admin (draft mode) for a request; scripts and the build never set it, so they read the disk. */
export function setOverlayProvider(p: () => Promise<Overlay>): void {
  provider = p;
}

const scoped = new AsyncLocalStorage<Overlay>();

/** Run `fn` with this overlay, whatever the request's own (approval checks a draft without touching other requests). */
export function withOverlay<T>(o: Overlay, fn: () => Promise<T>): Promise<T> {
  return scoped.run(o, fn);
}

async function overlay(): Promise<Map<string, string | null>> {
  const o = scoped.getStore() ?? (await provider());
  return new Map([...o].map(([k, v]) => [isAbsolute(k) ? k : join(process.cwd(), k), v]));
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
