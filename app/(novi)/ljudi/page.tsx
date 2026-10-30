import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Breadcrumbs } from "@/components/page/Breadcrumbs";
import { lifeYears } from "@/lib/content/ljudi";
import { getPhoto } from "@/lib/content/photos";
import type { Licnost } from "@/lib/content/types";
import { collectionPages, getSite } from "@/lib/links/site";

export const metadata: Metadata = {
  title: "Људи",
  description: "Личности из Сушице и људи који су селу обележили век: свештеници, учитељи, писци, градитељи.",
};

export default async function LjudiPage() {
  const site = await getSite();
  const people = await Promise.all((collectionPages(site, "ljudi") as unknown as Licnost[]).map(async (l) => ({ l, photo: await getPhoto(l.hero) })));
  return (
    <div className="px-[var(--margin)] pt-32 md:pt-40">
      <Breadcrumbs items={[{ href: "/", label: "Сушица" }, { label: "Људи" }]} />
      <h1 className="max-w-[16ch] text-[clamp(2.75rem,6vw,5.5rem)]">Људи</h1>
      <p className="mt-6 max-w-[52ch] text-[1.25rem] leading-[1.45]">Сушичани и пријатељи села о којима књиге пишу више од реда у стаблу.</p>
      <ol className="topics mt-16">
        {people.map(({ l, photo }) => (
          <li key={l.slug}>
            <Link href={`/ljudi/${l.slug}`} className="group grid gap-6 no-underline md:grid-cols-[minmax(0,1fr)_12rem]">
              <div>
                {lifeYears(l) && <span className="nums block font-display text-2xl text-film-gold">{lifeYears(l)}</span>}
                <span className="mt-1 block font-display text-3xl leading-tight transition-colors group-hover:text-film-gold">{l.title}</span>
                <span className="meta mt-1 block">{l.role}</span>
                <span className="mt-3 block max-w-[52ch] text-[1.0625rem] leading-relaxed text-film-ink/90">{l.summary}</span>
              </div>
              {photo && <Image src={photo.src} unoptimized={photo.unoptimized} width={photo.width} height={photo.height} alt={photo.caption} sizes="(min-width: 768px) 12rem, 100vw" className="h-auto w-full" style={{ filter: "sepia(.25) saturate(.85)" }} />}
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}
