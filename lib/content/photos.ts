import { overlayImage, readWikiFile } from "./wikiFs";
import { join } from "node:path";
import matter from "gray-matter";

export interface PhotoMeta {
  file: string;
  caption: string;
  source: string;
  author: string;
  skip: boolean;
}

const REGISTRY = join(process.cwd(), "wiki", "photos.md");

/**
 * The register after a re-extraction: rows produced now (keeping any hand-edited row for the same file),
 * then every earlier row the extraction did not produce (hand-added photos such as krstic/*).
 */
export function mergeRegister(previous: Map<string, PhotoMeta>, produced: PhotoMeta[]): PhotoMeta[] {
  const rows = produced.map((p) => previous.get(p.file) ?? p);
  const seen = new Set(rows.map((r) => r.file));
  return [...rows, ...[...previous.values()].filter((p) => !seen.has(p.file))];
}

/** The photo register (wiki/photos.md): one table row per published photo, keyed by its path under public/photos. */
export async function loadPhotos(path: string = REGISTRY): Promise<Map<string, PhotoMeta>> {
  let raw: string;
  try {
    raw = await readWikiFile(path);
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return new Map();
    throw e;
  }
  const rows = matter(raw).content.split("\n").filter((l) => l.startsWith("|"));
  const out = new Map<string, PhotoMeta>();
  for (const row of rows.slice(2)) {
    // a bar inside a value is escaped as \| (lib/admin/register.ts)
    const [file, caption, source, author, skip] = row.slice(1, -1).split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, "|"));
    if (file) out.set(file, { file, caption, source, author, skip: /^(да|yes|true)$/i.test(skip ?? "") });
  }
  return out;
}

export interface PhotoInfo extends PhotoMeta {
  src: string;
  width: number;
  height: number;
  /** A draft's picture, served privately: next/image must not send it through the optimizer (it has no cookie). */
  unoptimized?: boolean;
}

/** A published photo with its size, or null when the file is missing or marked skip. Server only. */
export async function getPhoto(file: string | undefined): Promise<PhotoInfo | null> {
  if (!file) return null;
  // a picture of the previewed draft: served privately by the admin, its size stored with it
  const draft = await overlayImage(file);
  if (draft) {
    const meta = (await loadPhotos()).get(file) ?? { file, caption: "", source: "", author: "", skip: false };
    return meta.skip ? null : { ...meta, ...draft, unoptimized: true };
  }
  const { existsSync } = await import("node:fs");
  const path = join(process.cwd(), "public", "photos", file);
  if (!existsSync(path)) return null;
  const meta = (await loadPhotos()).get(file) ?? { file, caption: "", source: "", author: "", skip: false };
  if (meta.skip) return null;
  const sharp = (await import("sharp")).default;
  const { width = 1600, height = 1067 } = await sharp(path).metadata();
  return { ...meta, src: `/photos/${file}`, width, height };
}
