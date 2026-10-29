import type { Metadata } from "next";
import { pageMetadata } from "@/lib/content/meta";
import { notFound } from "next/navigation";
import { Article } from "@/components/page/Article";
import { Documents } from "@/components/page/Documents";
import { Where } from "@/components/page/Where";
import { loadCollection } from "@/lib/content/load";
import type { Dokument, Tacka } from "@/lib/content/types";
import { getSite, kudaDalje, neighbours, placesOf } from "@/lib/links/site";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return (await loadCollection<Tacka>("letopis")).map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const page = (await getSite()).pages.get(`letopis:${slug}`) as (Tacka & { title: string }) | undefined;
  return page ? pageMetadata({ ...page, title: `${page.yearLabel} · ${page.title}` }) : {};
}

export default async function TackaPage({ params }: Props) {
  const { slug } = await params;
  const site = await getSite();
  const page = site.pages.get(`letopis:${slug}`);
  if (!page) notFound();
  const t = page as unknown as Tacka;
  const { prev, next } = neighbours(page, site);
  const ref = (p: typeof prev, label: string) => p && { href: `/letopis/${p.slug}`, label, title: `${(p as unknown as Tacka).yearLabel} · ${p.title}` };
  return (
    <Article
      page={page}
      marker={t.yearLabel}
      crumbs={[{ href: "/", label: "Сушица" }, { href: "/letopis", label: "Летопис" }, { label: t.yearLabel }]}
      backlinks={site.backlinks.get(page.key) ?? []}
      kudaDalje={kudaDalje(page, site)}
      prev={ref(prev, "Претходна")}
      next={ref(next, "Следећа")}
    >
      <Where places={placesOf(t.places, site)} />
      <Documents
        items={(t.documents ?? []).flatMap((slug) => {
          const d = site.pages.get(`dokumenti:${slug}`) as unknown as Dokument | undefined;
          return d ? [{ href: `/dokumenti/${d.slug}`, title: d.title, year: d.year }] : [];
        })}
      />
    </Article>
  );
}
