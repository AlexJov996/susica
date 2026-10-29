import type { Metadata } from "next";
import { pageMetadata } from "@/lib/content/meta";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Article } from "@/components/page/Article";
import { loadCollection } from "@/lib/content/load";
import { lifeYears } from "@/lib/content/ljudi";
import type { Licnost } from "@/lib/content/types";
import { getSite, kudaDalje, neighbours } from "@/lib/links/site";

type Props = { params: Promise<{ osoba: string }> };

export async function generateStaticParams() {
  return (await loadCollection("ljudi")).map((l) => ({ osoba: l.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { osoba } = await params;
  const page = (await getSite()).pages.get(`ljudi:${osoba}`);
  return page ? pageMetadata(page, "Људи") : {};
}

export default async function OsobaPage({ params }: Props) {
  const { osoba } = await params;
  const site = await getSite();
  const page = site.pages.get(`ljudi:${osoba}`);
  if (!page) notFound();
  const l = page as unknown as Licnost;
  const tree = l.person ? site.registry.byKey(`person:${l.person}`) : undefined;
  const house = tree?.familySlug ? site.registry.byKey(`family:${tree.familySlug}`) : undefined;
  const { prev, next } = neighbours(page, site);
  const ref = (p: typeof prev, label: string) => p && { href: `/ljudi/${p.slug}`, label, title: p.title };
  return (
    <Article
      page={page}
      marker={lifeYears(l) || l.role}
      crumbs={[{ href: "/", label: "Сушица" }, { href: "/ljudi", label: "Људи" }, { label: page.title }]}
      backlinks={site.backlinks.get(page.key) ?? []}
      kudaDalje={kudaDalje(page, site)}
      prev={ref(prev, "Претходна личност")}
      next={ref(next, "Следећа личност")}
    >
      {tree && (
        <p className="mt-12 max-w-[64ch] text-[1.0625rem]">
          <span className="meta mr-2">У стаблу:</span>
          <Link href={tree.href}>{tree.title}</Link>
          {house && <span className="text-film-muted"> — {house.title}</span>}
        </p>
      )}
    </Article>
  );
}
