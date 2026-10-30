import Image from "next/image";
import Link from "next/link";
import type { PhotoInfo } from "@/lib/content/photos";

/** The church on the home page: three pictures, one sentence, the way in. */
export function Crkva({ photos, summary }: { photos: PhotoInfo[]; summary: string }) {
  return (
    <section aria-labelledby="crkva" className="px-[var(--margin)] pt-32">
      <h2 id="crkva" data-in-item className="text-[clamp(2.25rem,4vw,3.75rem)]">Црква Светог Димитрија</h2>
      <p data-in-item className="mt-5 max-w-[52ch]">{summary}</p>
      <ul className="mt-10 grid gap-6 sm:grid-cols-3">
        {photos.map((p) => (
          <li key={p.src}>
            <Link href="/crkva" className="block no-underline">
              <Image src={p.src} unoptimized={p.unoptimized} width={p.width} height={p.height} alt={p.caption} sizes="(min-width: 640px) 33vw, 100vw" className="aspect-[4/5] h-auto w-full object-cover" style={{ filter: "sepia(.25) saturate(.85)" }} />
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-6">
        <Link href="/crkva" className="underline decoration-film-gold/60 underline-offset-4 hover:text-film-gold">Шест чинова цркве</Link>
      </p>
    </section>
  );
}
