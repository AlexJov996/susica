import type { Metadata } from "next";
import { pageMetadata } from "@/lib/content/meta";
import { notFound } from "next/navigation";
import { AtarMap } from "@/components/atar/AtarMap";
import { kindName } from "@/components/atar/kinds";
import { Article } from "@/components/page/Article";
import { loadCollection } from "@/lib/content/load";
import type { Mesto } from "@/lib/content/types";
import { getSite, kudaDalje, neighbours } from "@/lib/links/site";
import { asMesto, mapPlaces } from "@/lib/atar/places";

type Props = { params: Promise<{ mesto: string }> };

export async function generateStaticParams() {
  return (await loadCollection<Mesto>("atar")).map((m) => ({ mesto: m.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { mesto } = await params;
  const page = (await getSite()).pages.get(`atar:${mesto}`);
  return page ? pageMetadata(page, "Атар") : {};
}

export default async function MestoPage({ params }: Props) {
  const { mesto } = await params;
  const site = await getSite();
  const page = site.pages.get(`atar:${mesto}`);
  if (!page) notFound();
  const m = asMesto(page);
  const { prev, next } = neighbours(page, site);
  const ref = (p: typeof prev, label: string) => p && { href: `/atar/${p.slug}`, label, title: p.title };
  const here = mapPlaces(site).filter((p) => p.slug === m.slug);
  return (
    <Article
      page={page}
      marker={kindName(m.kind)}
      crumbs={[{ href: "/", label: "Сушица" }, { href: "/atar", label: "Атар" }, { label: page.title }]}
      backlinks={site.backlinks.get(page.key) ?? []}
      kudaDalje={kudaDalje(page, site)}
      prev={ref(prev, "Претходно место")}
      next={ref(next, "Следеће место")}
    >
      <section aria-label="На скици атара" className="mt-14 max-w-3xl">
        <AtarMap places={here} route={[]} compact current={m.slug} />
      </section>
    </Article>
  );
}
