import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Breadcrumbs } from "@/components/page/Breadcrumbs";
import { centuryOf } from "@/lib/content/century";
import { getPhoto } from "@/lib/content/photos";
import type { Tacka } from "@/lib/content/types";
import { collectionPages, getSite } from "@/lib/links/site";

export const metadata: Metadata = {
  title: "Летопис",
  description: "Седам векова Сушице, од повеље краља Милутина 1321. до данас, у тачкама које воде на своје стране.",
};

export default async function LetopisPage() {
  const site = await getSite();
  const tacke = collectionPages(site, "letopis") as unknown as (Tacka & { key: string })[];
  const withPhotos = await Promise.all(tacke.map(async (t) => ({ t, photo: await getPhoto(t.hero) })));
  const centuries = new Map<string, typeof withPhotos>();
  for (const item of withPhotos) {
    const { label } = centuryOf(item.t.year);
    centuries.set(label, [...(centuries.get(label) ?? []), item]);
  }
  return (
    <div className="px-[var(--margin)] pt-32 md:pt-40">
      <Breadcrumbs items={[{ href: "/", label: "Сушица" }, { label: "Летопис" }]} />
      <h1 className="max-w-[16ch] text-[clamp(2.75rem,6vw,5.5rem)]">Седам векова у {tacke.length} тачака</h1>
      <p className="mt-6 max-w-[52ch] text-[1.25rem] leading-[1.45]">
        Од повеље краља Милутина до данас, по књигама Крсте Г. Крстића и Ђорђа и Небојше Јевтића. Свака тачка води на своју страну.
      </p>
      {centuries.size > 1 && (
        <nav aria-label="Векови" className="mt-10 flex flex-wrap gap-2">
          {[...centuries.keys()].map((c) => (
            <a key={c} href={`#${c.replace(/\W+/g, "")}`} className="rounded-full bg-film-surface px-4 py-2 text-base no-underline transition-colors hover:bg-[#2a231b]">{c}</a>
          ))}
        </nav>
      )}
      {[...centuries].map(([label, items]) => (
        <section key={label} id={label.replace(/\W+/g, "")} className="mt-24 scroll-mt-28">
          <h2 className="text-[clamp(2rem,3.4vw,3rem)] text-film-muted">{label}</h2>
          <ol className="mt-8 grid gap-x-10 gap-y-14 md:grid-cols-2">
            {items.map(({ t, photo }) => (
              <li key={t.slug}>
                <Link href={`/letopis/${t.slug}`} className="group grid grid-cols-[minmax(0,1fr)_8.5rem] gap-5 no-underline sm:grid-cols-[minmax(0,1fr)_11rem]">
                  <div>
                    <span className="nums block font-display text-4xl text-film-gold md:text-5xl">{t.yearLabel}</span>
                    <span className="mt-2 block font-display text-2xl leading-tight transition-colors group-hover:text-film-gold">{t.title}</span>
                    <span className="mt-3 block text-base leading-relaxed text-film-ink/90">{t.summary}</span>
                  </div>
                  {photo && (
                    <Image src={photo.src} unoptimized={photo.unoptimized} width={photo.width} height={photo.height} alt={photo.caption} sizes="11rem" className="aspect-[4/5] w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]" style={{ filter: "sepia(.25) saturate(.85)" }} />
                  )}
                </Link>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}
