import type { Metadata } from "next";
import { pageMetadata } from "@/lib/content/meta";
import { notFound } from "next/navigation";
import { Article } from "@/components/page/Article";
import { Figure } from "@/components/page/Figure";
import { loadCollection } from "@/lib/content/load";
import { getPhoto } from "@/lib/content/photos";
import type { Dokument } from "@/lib/content/types";
import { getSite, kudaDalje, neighbours } from "@/lib/links/site";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return (await loadCollection("dokumenti")).map((d) => ({ slug: d.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const page = (await getSite()).pages.get(`dokumenti:${slug}`);
  return page ? pageMetadata({ ...page, hero: (page as unknown as { image?: string }).image }, "Документи") : {};
}

export default async function DokumentPage({ params }: Props) {
  const { slug } = await params;
  const site = await getSite();
  const page = site.pages.get(`dokumenti:${slug}`);
  if (!page) notFound();
  const d = page as unknown as Dokument;
  const more = (await Promise.all((d.images ?? []).map((f) => getPhoto(f)))).filter((p) => !!p);
  const { prev, next } = neighbours(page, site);
  const ref = (p: typeof prev, label: string) => p && { href: `/dokumenti/${p.slug}`, label, title: p.title };
  return (
    <Article
      // the facsimile opens the page, where an article has its picture
      page={{ ...page, hero: d.image }}
      marker={d.year}
      crumbs={[{ href: "/", label: "Сушица" }, { href: "/dokumenti", label: "Документи" }, { label: page.title }]}
      backlinks={site.backlinks.get(page.key) ?? []}
      kudaDalje={kudaDalje(page, site)}
      prev={ref(prev, "Претходни документ")}
      next={ref(next, "Следећи документ")}
    >
      {!d.transcript && <p className="meta mt-10 max-w-[64ch]">Препис није дат у књизи.</p>}
      {more.map((p) => (
        <Figure key={p.file} photo={p} className="mt-12 max-w-5xl" />
      ))}
    </Article>
  );
}
