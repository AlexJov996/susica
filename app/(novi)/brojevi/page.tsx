import type { Metadata } from "next";
import { TableBlock } from "@/components/brojevi/TableBlock";
import { Breadcrumbs } from "@/components/page/Breadcrumbs";
import type { Tabela } from "@/lib/content/types";
import { collectionPages, getSite } from "@/lib/links/site";

export const metadata: Metadata = {
  title: "Бројеви",
  description: "Сушица у бројевима: пописи од 1455. до 1991, национални састав, исељени, родови и школовани, према двема књигама о селу.",
};

export default async function BrojeviPage() {
  const site = await getSite();
  const tables = collectionPages(site, "brojevi");
  return (
    <div className="px-[var(--margin)] pt-32 md:pt-40">
      <Breadcrumbs items={[{ href: "/", label: "Сушица" }, { label: "Бројеви" }]} />
      <h1 className="max-w-[16ch] text-[clamp(2.75rem,6vw,5.5rem)]">Бројеви</h1>
      <p className="mt-6 max-w-[52ch] text-[1.25rem] leading-[1.45]">Пописи, табеле и спискови из књига Крсте Г. Крстића и Ђорђа и Небојше Јевтића, онако како су у њима одштампани.</p>
      <nav aria-label="Табеле" className="mt-10 flex flex-wrap gap-2">
        {tables.map((t) => (
          <a key={t.slug} href={`#${t.slug}`} className="rounded-full bg-film-surface px-4 py-2 text-base no-underline transition-colors hover:bg-[#2a231b]">
            {t.title}
          </a>
        ))}
      </nav>
      {tables.map((t) => (
        <TableBlock key={t.slug} table={t as unknown as Tabela} html={t.html} />
      ))}
    </div>
  );
}
