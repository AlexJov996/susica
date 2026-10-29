import type { Metadata } from "next";
import { pageMetadata } from "@/lib/content/meta";
import { notFound } from "next/navigation";
import { Article } from "@/components/page/Article";
import { loadCollection } from "@/lib/content/load";
import { getSite, kudaDalje, neighbours } from "@/lib/links/site";

type Props = { params: Promise<{ tema: string }> };

export async function generateStaticParams() {
  return (await loadCollection("zivot")).map((t) => ({ tema: t.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { tema } = await params;
  const page = (await getSite()).pages.get(`zivot:${tema}`);
  return page ? pageMetadata(page, "Живот") : {};
}

export default async function TemaPage({ params }: Props) {
  const { tema } = await params;
  const site = await getSite();
  const page = site.pages.get(`zivot:${tema}`);
  if (!page) notFound();
  const { prev, next } = neighbours(page, site);
  const ref = (p: typeof prev, label: string) => p && { href: `/zivot/${p.slug}`, label, title: p.title };
  return (
    <Article
      page={page}
      marker="Живот"
      crumbs={[{ href: "/", label: "Сушица" }, { href: "/zivot", label: "Живот" }, { label: page.title }]}
      backlinks={site.backlinks.get(page.key) ?? []}
      kudaDalje={kudaDalje(page, site)}
      prev={ref(prev, "Претходна тема")}
      next={ref(next, "Следећа тема")}
    />
  );
}
