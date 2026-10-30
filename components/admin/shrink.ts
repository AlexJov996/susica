/**
 * A picture made small enough to upload: drawn onto a canvas at most 2400 px on the longer side and exported as
 * WebP. A file the browser cannot decode (an iPhone HEIC in some browsers) goes up unchanged, so the server's
 * Serbian message about the format reaches the admin.
 */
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
  const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, "image/webp", 0.85));
  return blob ?? file;
}
