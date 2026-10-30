import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ActsTimeline } from "@/components/crkva/ActsTimeline";
import { FloorPlan } from "@/components/crkva/FloorPlan";
import { Sources } from "@/components/page/Sources";
import { WindowGrow } from "@/components/scenes/WindowGrow";
import { loadCrkvaIntro } from "@/lib/content/load";
import { getPhoto } from "@/lib/content/photos";
import type { Cin } from "@/lib/content/types";
import { collectionPages, getSite } from "@/lib/links/site";

export const metadata: Metadata = {
  title: "Црква",
  description: "Црква Светог Димитрија у Сушици у шест чинова: од средњовековног храма до обнове и освећења.",
};

export default async function CrkvaPage() {
  const [site, intro] = await Promise.all([getSite(), loadCrkvaIntro()]);
  const acts = collectionPages(site, "crkva") as unknown as Cin[];
  const actHref = (n: number) => {
    const a = acts.find((x) => x.order === n);
    return a ? { href: `/crkva/${a.slug}`, act: `${a.order}. чин, ${a.title}` } : null;
  };
  const [hero, actPhotos, tokens] = await Promise.all([
    getPhoto(intro.hero),
    Promise.all(acts.map(async (act) => ({ act, photo: await getPhoto(act.hero) }))),
    Promise.all(intro.tokens.map(async (t) => ({ ...t, pic: await getPhoto(t.photo), to: actHref(t.cin) }))),
  ]);
  const plan = intro.plan.flatMap((p) => {
    const to = actHref(p.cin);
    return to ? [{ id: p.part, ...to }] : [];
  });
  return (
    <>
      <WindowGrow photo={hero} lineA="Црква" lineB="Светог Димитрија" lead={intro.summary} cta={{ href: acts[0] ? `/crkva/${acts[0].slug}` : "/crkva", label: "Први чин" }} />
      <div className="px-[var(--margin)]">
        <div className="prose-film mt-24" dangerouslySetInnerHTML={{ __html: intro.bodyHtml }} />
        <section aria-labelledby="cinovi" className="mt-24">
          <h2 id="cinovi" className="text-[clamp(2rem,3.4vw,3rem)]">Шест чинова</h2>
          <div className="mt-10">
            <ActsTimeline acts={actPhotos} />
          </div>
        </section>
        {plan.length > 0 && (
          <section aria-labelledby="osnova" className="mt-24 max-w-4xl">
            <h2 id="osnova" className="text-[clamp(2rem,3.4vw,3rem)]">Основа цркве</h2>
            <div className="mt-8">
              <FloorPlan parts={plan} />
            </div>
          </section>
        )}
        {intro.people.length > 0 && (
          <section aria-labelledby="ljudi" className="mt-24 max-w-[64ch]">
            <h2 id="ljudi" className="text-[clamp(2rem,3.4vw,3rem)]">Људи цркве</h2>
            <ul className="church-people mt-8">
              {intro.people.map((p) => {
                const to = actHref(p.cin);
                return (
                  <li key={`${p.name}-${p.role}`}>
                    {p.ref ? <Link href={`/loze/${p.ref}`}>{p.name}</Link> : <b>{p.name}</b>}
                    <span>, {p.role}</span>
                    {to && (
                      <Link href={to.href} className="meta ml-2">
                        {to.act.split(",")[0]}
                      </Link>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        )}
        {tokens.length > 0 && (
          <section aria-labelledby="znamenja" className="mt-24">
            <h2 id="znamenja" className="text-[clamp(2rem,3.4vw,3rem)]">Знамења</h2>
            <ul className="tokens mt-10 grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
              {tokens.map((t) => (
                <li key={t.title}>
                  <Link href={t.to?.href ?? "/crkva"} className="group block no-underline">
                    {t.pic && <Image src={t.pic.src} unoptimized={t.pic.unoptimized} width={t.pic.width} height={t.pic.height} alt={t.pic.caption} sizes="(min-width: 1024px) 22rem, 100vw" className="h-auto w-full" style={{ filter: "sepia(.25) saturate(.85)" }} />}
                    <span className="mt-4 block font-display text-2xl transition-colors group-hover:text-film-gold">{t.title}</span>
                  </Link>
                  <p className="mt-2 text-base leading-relaxed">{t.text}</p>
                </li>
              ))}
            </ul>
          </section>
        )}
        <Sources sources={intro.sources} />
      </div>
    </>
  );
}
