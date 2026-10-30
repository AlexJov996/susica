import Image from "next/image";
import Link from "next/link";
import { getPhoto } from "@/lib/content/photos";
import type { KudaDaljeItem } from "@/lib/links/site";

const WHY: Record<KudaDaljeItem["why"], string> = { sledeca: "Следећа", prethodna: "Претходна", "iz-teksta": "Из текста", "vidi-i": "Види и" };

export async function KudaDalje({ items }: { items: KudaDaljeItem[] }) {
  if (items.length === 0) return null;
  const photos = await Promise.all(items.map((i) => getPhoto(i.hero)));
  return (
    <section aria-labelledby="dalje" className="mt-24 bg-film-surface px-[var(--margin)] py-12">
      <h2 id="dalje" className="text-3xl">Куда даље</h2>
      <ul className="mt-8 grid gap-8 md:grid-cols-3">
        {items.map((i, n) => {
          const photo = photos[n];
          return (
            <li key={i.href}>
              <Link href={i.href} className="group block no-underline">
                {photo && (
                  <span className="mb-4 block overflow-hidden">
                    <Image src={photo.src} unoptimized={photo.unoptimized} width={photo.width} height={photo.height} alt="" sizes="(min-width: 768px) 30vw, 100vw" className="aspect-[3/2] w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]" style={{ filter: "sepia(.25) saturate(.85)" }} />
                  </span>
                )}
                <span className="meta block">{i.label ?? WHY[i.why]}</span>
                <span className="mt-1 block font-display text-2xl leading-tight transition-colors group-hover:text-film-gold">{i.title} →</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
