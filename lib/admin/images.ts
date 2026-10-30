import { createHash } from "node:crypto";
import sharp from "sharp";
import { slugify } from "@/lib/parser/slugify";

export const MAX_UPLOAD = 4 * 1024 * 1024;
const MAX_SIDE = 2400;

/** `admin/<slug>-<6 hex>.webp`: the slug from the caption (else the file name), the hex from the picture itself. */
export function imageName(bytes: Buffer, caption: string, fileName: string): string {
  const base = slugify(caption.trim() || fileName.replace(/\.[a-z0-9]+$/i, "")).slice(0, 40).replace(/-+$/, "") || "slika";
  const hash = createHash("sha256").update(bytes).digest("hex").slice(0, 6);
  return `admin/${base}-${hash}.webp`;
}

/**
 * An uploaded picture as the site keeps it: upright (the camera's orientation applied), at most 2400 px on the
 * longer side, WebP at quality 82, and without any metadata (no location, camera or colour profile).
 */
export async function processUpload(bytes: Buffer, fileName: string, meta: { caption: string }): Promise<{ file: string; data: Buffer; width: number; height: number } | { error: string }> {
  if (bytes.length > MAX_UPLOAD) return { error: "Слика је превелика (више од 4 MB). Смањите је или је сачувајте као JPEG па покушајте поново." };
  try {
    // sharp writes no metadata unless asked (withMetadata), so EXIF, GPS, XMP and ICC are all dropped here
    const { data, info } = await sharp(bytes).rotate().resize({ width: MAX_SIDE, height: MAX_SIDE, fit: "inside", withoutEnlargement: true }).webp({ quality: 82 }).toBuffer({ resolveWithObject: true });
    return { file: imageName(data, meta.caption, fileName), data, width: info.width, height: info.height };
  } catch {
    return { error: "Ова слика не може да се прочита; сачувајте је као JPEG или PNG па покушајте поново." };
  }
}
