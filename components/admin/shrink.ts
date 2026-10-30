/**
 * A picture made small enough to upload: drawn onto a canvas at most 2400 px on the longer side and exported as
 * WebP (or JPEG where the browser cannot write WebP). A file the browser cannot decode (an iPhone HEIC in some
 * browsers) is returned unchanged; the picker refuses it if it is too large, else the server says what to do.
 */
export const MAX_UPLOAD = 4 * 1024 * 1024;

export async function shrinkImage(file: File, maxSide = 2400): Promise<Blob> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    return file;
  }
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await encodeWithin((type, q) => new Promise<Blob | null>((ok) => canvas.toBlob(ok, type, q)), MAX_UPLOAD);
  return blob ?? file;
}

/**
 * The smallest acceptable export: WebP at 0.85, else JPEG (Safari cannot write WebP and would hand back a large
 * PNG), lowering the JPEG quality step by step until the file fits under `max`; null when even 0.4 does not.
 */
export async function encodeWithin(encode: (type: string, quality: number) => Promise<Blob | null>, max: number): Promise<Blob | null> {
  const webp = await encode("image/webp", 0.85);
  if (webp && webp.type === "image/webp" && webp.size <= max) return webp;
  for (const q of [0.85, 0.7, 0.55, 0.4]) {
    const jpeg = await encode("image/jpeg", q);
    if (jpeg && jpeg.size <= max) return jpeg;
  }
  return null;
}
