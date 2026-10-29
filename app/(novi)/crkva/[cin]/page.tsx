import type { Metadata } from "next";
import { pageMetadata } from "@/lib/content/meta";
import { notFound } from "next/navigation";
import { Article } from "@/components/page/Article";
import { Where } from "@/components/page/Where";
import { loadCollection } from "@/lib/content/load";
import type { Cin } from "@/lib/content/types";
import { getSite, kudaDalje, neighbours, placesOf } from "@/lib/links/site";

type Props = { params: Promise<{ cin: string }> };

export async function generateStaticParams() {
  return (await loadCollection<Cin>("crkva")).map((c) => ({ cin: c.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { cin } = await params;
  const page = (await getSite()).pages.get(`crkva:${cin}`);
  return page ? pageMetadata(page, "Црква") : {};
}

export default async function CinPage({ params }: Props) {
  const { cin } = await params;
  const site = await getSite();
  const page = site.pages.get(`crkva:${cin}`);
  if (!page) notFound();
  const c = page as unknown as Cin;
  const { prev, next } = neighbours(page, site);
  const ref = (p: typeof prev, label: string) => p && { href: `/crkva/${p.slug}`, label, title: `${(p as unknown as Cin).order}. чин · ${p.title}` };
  return (
    <Article
      page={page}
      marker={c.years}
      crumbs={[{ href: "/", label: "Сушица" }, { href: "/crkva", label: "Црква" }, { label: `${c.order}. чин` }]}
      backlinks={site.backlinks.get(page.key) ?? []}
      kudaDalje={kudaDalje(page, site)}
      prev={ref(prev, "Претходни чин")}
      next={ref(next, "Следећи чин")}
    >
      <Where places={placesOf(c.places, site)} />
    </Article>
  );
}
