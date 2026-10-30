import Image from "next/image";
import type { PhotoInfo } from "@/lib/content/photos";

export function Figure({ photo, alt, priority = false, className = "" }: { photo: PhotoInfo | null; alt?: string; priority?: boolean; className?: string }) {
  if (!photo) return null;
  const credit = [photo.author, photo.source].filter(Boolean).join(" · ");
  return (
    <figure className={className}>
      <Image
        src={photo.src}
        width={photo.width}
        height={photo.height}
        alt={alt ?? photo.caption}
        priority={priority}
        // a draft's picture is served privately to the signed-in admin; the optimizer cannot send their cookie
        unoptimized={photo.src.startsWith("/api/")}
        sizes="(min-width: 1024px) 64rem, 100vw"
        className="h-auto max-h-[80vh] w-auto max-w-full bg-film-surface"
        style={{ filter: "sepia(.25) saturate(.85) contrast(1.04)" }}
      />
      {(photo.caption || credit) && (
        <figcaption className="meta mt-3 max-w-[64ch]">
          {photo.caption && <span className="text-film-ink/80">{photo.caption}</span>}
          {photo.caption && credit && " — "}
          {credit}
        </figcaption>
      )}
    </figure>
  );
}
