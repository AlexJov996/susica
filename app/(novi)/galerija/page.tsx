import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Breadcrumbs } from "@/components/page/Breadcrumbs";
import { galleryGroups } from "@/lib/content/gallery";
import { loadCrkvaIntro } from "@/lib/content/load";
import { getPhoto, loadPhotos } from "@/lib/content/photos";
import { getSite } from "@/lib/links/site";

export const metadata: Metadata = {
  title: "Галерија",
  description: "Све фотографије из књиге Ђорђа и Небојше Јевтића и из Крстићеве књиге, по деловима књиге, са натписима и страницама на којима се појављују.",
};

export default async function GalerijaPage() {
  const [site, photos, crkva] = await Promise.all([getSite(), loadPhotos(), loadCrkvaIntro()]);
  // the church page shows its intro picture and its tokens outside any wiki page
  const church = [...(crkva.hero ? [crkva.hero] : []), ...crkva.tokens.map((t) => t.photo)].map((file) => ({ file, href: "/crkva", title: "Црква" }));
  const groups = await Promise.all(
    galleryGroups(site, photos, church).map(async (g) => ({ ...g, photos: (await Promise.all(g.photos.map(async (p) => ({ p, img: await getPhoto(p.file) })))).filter((x) => x.img) })),
  );
  return (
    <div className="px-[var(--margin)] pt-32 md:pt-40">
      <Breadcrumbs items={[{ href: "/", label: "Сушица" }, { label: "Галерија" }]} />
      <h1 className="max-w-[16ch] text-[clamp(2.75rem,6vw,5.5rem)]">Галерија</h1>
      <p className="mt-6 max-w-[52ch] text-[1.25rem] leading-[1.45]">Фотографије из обе књиге, по деловима књиге из којих потичу. Испод сваке је натпис из књиге и страна сајта на којој се појављује.</p>
      <nav aria-label="Делови" className="mt-10 flex flex-wrap gap-2">
        {groups.map((g) => (
          <a key={g.key} href={`#deo-${g.key}`} className="rounded-full bg-film-surface px-4 py-2 text-base no-underline transition-colors hover:bg-[#2a231b]">
            {g.title}
          </a>
        ))}
      </nav>
      {groups.map((g) => (
        <section key={g.key} id={`deo-${g.key}`} aria-labelledby={`deo-${g.key}-h`} className="mt-24 scroll-mt-32">
          <h2 id={`deo-${g.key}-h`} className="max-w-[24ch] text-[clamp(2rem,3.4vw,3rem)]">
            {g.title}
          </h2>
          <ul className="gallery mt-10">
            {g.photos.map(({ p, img }) => (
              <li key={p.file}>
                <figure className="m-0">
                  <Image src={img!.src} unoptimized={img!.unoptimized} width={img!.width} height={img!.height} alt={p.caption || `Фотографија из књиге (${p.source})`} loading="lazy" sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 100vw" className="h-auto w-full" style={{ filter: "sepia(.25) saturate(.85)" }} />
                  <figcaption className="mt-3 text-base leading-snug">
                    {p.caption}
                    <span className={`meta block${p.caption ? " mt-1" : ""}`}>
                      {p.source}
                      {p.author && `, ${p.author}`}
                    </span>
                    {p.usedIn.length > 0 && (
                      <span className="meta mt-1 block">
                        Где се појављује:{" "}
                        {p.usedIn.map((u, i) => (
                          <span key={u.href}>
                            {i > 0 && ", "}
                            <Link href={u.href}>{u.title}</Link>
                          </span>
                        ))}
                      </span>
                    )}
                  </figcaption>
                </figure>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
