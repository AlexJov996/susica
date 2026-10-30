import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Breadcrumbs } from "@/components/page/Breadcrumbs";
import { getPhoto } from "@/lib/content/photos";
import { collectionPages, getSite } from "@/lib/links/site";

export const metadata: Metadata = {
  title: "Живот",
  description: "Народни живот у Сушици: занимања, кућа, јело, вршидба, славе, свадбе, школа, вода и пут, према двема књигама о селу.",
};

export default async function ZivotPage() {
  const site = await getSite();
  const themes = await Promise.all(collectionPages(site, "zivot").map(async (t) => ({ t, photo: await getPhoto(t.hero) })));
  return (
    <div className="px-[var(--margin)] pt-32 md:pt-40">
      <Breadcrumbs items={[{ href: "/", label: "Сушица" }, { label: "Живот" }]} />
      <h1 className="max-w-[16ch] text-[clamp(2.75rem,6vw,5.5rem)]">Живот</h1>
      <p className="mt-6 max-w-[52ch] text-[1.25rem] leading-[1.45]">Како се у Сушици радило, становало, јело, славило и учило, онако како су то записали Крста Г. Крстић и Ђорђе и Небојша Јевтић.</p>
      <ol className="topics mt-16">
        {themes.map(({ t, photo }) => (
          <li key={t.slug}>
            <Link href={`/zivot/${t.slug}`} className="group grid gap-6 no-underline md:grid-cols-[minmax(0,1fr)_14rem]">
              <div>
                <span className="block font-display text-3xl leading-tight transition-colors group-hover:text-film-gold">{t.title}</span>
                <span className="mt-3 block max-w-[52ch] text-[1.0625rem] leading-relaxed text-film-ink/90">{t.summary}</span>
              </div>
              {photo && <Image src={photo.src} unoptimized={photo.unoptimized} width={photo.width} height={photo.height} alt={photo.caption} sizes="(min-width: 768px) 14rem, 100vw" className="h-auto w-full" style={{ filter: "sepia(.25) saturate(.85)" }} />}
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}
