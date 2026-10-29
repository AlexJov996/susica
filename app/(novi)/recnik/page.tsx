import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/page/Breadcrumbs";
import { Sources } from "@/components/page/Sources";
import { loadRecnik } from "@/lib/content/load";
import { getSite, renderInSite } from "@/lib/links/site";

export const metadata: Metadata = {
  title: "Речник",
  description: "Мање познате речи из Сушице, по речнику из књиге Крсте Г. Крстића.",
};

export default async function RecnikPage() {
  const [site, recnik] = await Promise.all([getSite(), loadRecnik()]);
  return (
    <div className="px-[var(--margin)] pt-32 md:pt-40">
      <Breadcrumbs items={[{ href: "/", label: "Сушица" }, { label: "Речник" }]} />
      <h1 className="max-w-[16ch] text-[clamp(2.75rem,6vw,5.5rem)]">Речник</h1>
      <p className="mt-6 max-w-[52ch] text-[1.25rem] leading-[1.45]">{recnik.summary}</p>
      <div className="prose-film mt-10" dangerouslySetInnerHTML={{ __html: renderInSite(recnik.bodyMd, site).html }} />
      <dl className="glossary mt-12">
        {recnik.words.map((w) => {
          const to = w.vidi ? site.registry.byKey(w.vidi) : undefined;
          return (
            <div key={w.word}>
              <dt className="font-display text-2xl">{w.word}</dt>
              <dd className="mt-1 text-[1.0625rem] leading-relaxed">
                {w.meaning}
                {to && (
                  <span className="meta ml-2">
                    види: <Link href={to.href}>{to.title}</Link>
                  </span>
                )}
              </dd>
            </div>
          );
        })}
      </dl>
      <Sources sources={recnik.sources} />
    </div>
  );
}
