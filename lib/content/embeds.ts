import type { PhotoInfo } from "./photos";

// Photos placed inside the text with `![[jevtic/4-31.webp]]` on a line of its own.
// They render full column width with the caption and source from wiki/photos.md (spec §7).

const EMBED = /!\[\[([^\]]+)\]\]/g;

export function photoEmbeds(md: string): string[] {
  return [...md.matchAll(EMBED)].map((m) => m[1].trim());
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function embedPhotos(html: string, photos: Map<string, PhotoInfo>): string {
  return html.replace(/<p>\s*!\[\[([^\]]+)\]\]\s*<\/p>/g, (_m, file: string) => {
    const p = photos.get(file.trim());
    if (!p) return "";
    const credit = [p.author, p.source].filter(Boolean).join(" · ");
    const caption = [p.caption && `<span>${esc(p.caption)}</span>`, credit && esc(credit)].filter(Boolean).join(" — ");
    return `<figure class="embed"><img src="${p.src}" width="${p.width}" height="${p.height}" alt="${esc(p.caption)}" loading="lazy" decoding="async">${caption ? `<figcaption>${caption}</figcaption>` : ""}</figure>`;
  });
}
