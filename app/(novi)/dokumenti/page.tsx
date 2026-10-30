import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Breadcrumbs } from "@/components/page/Breadcrumbs";
import { getPhoto } from "@/lib/content/photos";
import type { Dokument } from "@/lib/content/types";
import { collectionPages, getSite } from "@/lib/links/site";

export const metadata: Metadata = {
  title: "Документи",
  description: "Повеља, дефтер, пописи и записи о Сушици, онако како их књиге доносе: факсимил, препис где га књига даје, и где се помињу.",
};

export default async function DokumentiPage() {
  const site = await getSite();
  const docs = await Promise.all((collectionPages(site, "dokumenti") as unknown as Dokument[]).map(async (d) => ({ d, photo: await getPhoto(d.image) })));
  return (
    <div className="px-[var(--margin)] pt-32 md:pt-40">
      <Breadcrumbs items={[{ href: "/", label: "Сушица" }, { label: "Документи" }]} />
      <h1 className="max-w-[16ch] text-[clamp(2.75rem,6vw,5.5rem)]">Документи</h1>
      <p className="mt-6 max-w-[52ch] text-[1.25rem] leading-[1.45]">Списи о Сушици које књиге преносе, од Милутинове повеље до новинских записа, са факсимилом и преписом где га књига даје.</p>
      <ol className="topics mt-16">
        {docs.map(({ d, photo }) => (
          <li key={d.slug}>
            <Link href={`/dokumenti/${d.slug}`} className="group grid gap-6 no-underline md:grid-cols-[minmax(0,1fr)_12rem]">
              <div>
                <span className="nums block font-display text-2xl text-film-gold">{d.year}</span>
                <span className="mt-1 block font-display text-3xl leading-tight transition-colors group-hover:text-film-gold">{d.title}</span>
                <span className="mt-3 block max-w-[52ch] text-[1.0625rem] leading-relaxed text-film-ink/90">{d.summary}</span>
              </div>
              {photo && <Image src={photo.src} unoptimized={photo.unoptimized} width={photo.width} height={photo.height} alt={photo.caption} sizes="(min-width: 768px) 12rem, 100vw" className="h-auto w-full" />}
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}
