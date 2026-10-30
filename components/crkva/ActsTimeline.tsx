import Image from "next/image";
import Link from "next/link";
import type { PhotoInfo } from "@/lib/content/photos";
import type { Cin } from "@/lib/content/types";

/** The six acts as a vertical chronicle of the church: years, title, summary, a picture, and the way in. */
export function ActsTimeline({ acts }: { acts: { act: Cin; photo: PhotoInfo | null }[] }) {
  return (
    <ol className="acts">
      {acts.map(({ act, photo }) => (
        <li key={act.slug}>
          <Link href={`/crkva/${act.slug}`} className="group grid gap-6 no-underline md:grid-cols-[minmax(0,1fr)_16rem]">
            <div>
              <span className="meta">{act.order}. чин</span>
              <span className="nums mt-1 block font-display text-4xl text-film-gold md:text-5xl">{act.years}</span>
              <span className="mt-2 block font-display text-3xl leading-tight transition-colors group-hover:text-film-gold">{act.title}</span>
              <span className="mt-3 block max-w-[52ch] text-[1.0625rem] leading-relaxed text-film-ink/90">{act.summary}</span>
            </div>
            {photo && <Image src={photo.src} unoptimized={photo.unoptimized} width={photo.width} height={photo.height} alt={photo.caption} sizes="(min-width: 768px) 16rem, 100vw" className="h-auto w-full" style={{ filter: "sepia(.25) saturate(.85)" }} />}
          </Link>
        </li>
      ))}
    </ol>
  );
}
