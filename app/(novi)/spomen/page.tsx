import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/page/Breadcrumbs";
import { Sources } from "@/components/page/Sources";
import { SpomenGroup } from "@/components/spomen/SpomenGroup";
import { resolveSpomenName } from "@/lib/content/spomen";
import type { SpomenGrupa } from "@/lib/content/types";
import { collectionPages, getSite } from "@/lib/links/site";

export const metadata: Metadata = {
  title: "Спомен",
  description: "Сушичани у ратовима, заробљеништву и интернацији, и они који су страдали, по списковима из обе књиге о селу.",
};

export default async function SpomenPage() {
  const site = await getSite();
  const groups = collectionPages(site, "spomen");
  const sources = [...new Set(groups.flatMap((g) => g.sources))];
  return (
    <div className="px-[var(--margin)] pt-32 md:pt-40">
      <Breadcrumbs items={[{ href: "/", label: "Сушица" }, { label: "Спомен" }]} />
      <h1 className="max-w-[16ch] text-[clamp(2.75rem,6vw,5.5rem)]">Спомен</h1>
      <p className="mt-6 max-w-[52ch] text-[1.25rem] leading-[1.45]">
        Имена Сушичана из ратова, заробљеништва и интернације, и оних који су страдали, онако како их наводе Крста Г. Крстић и Ђорђе и Небојша Јевтић. Име води у стабло кад га стабло потврђује.
      </p>
      <nav aria-label="Групе" className="mt-10 flex flex-wrap gap-2">
        {groups.map((g) => (
          <a key={g.slug} href={`#${g.slug}`} className="rounded-full bg-film-surface px-4 py-2 text-base no-underline transition-colors hover:bg-[#2a231b]">
            {g.title}
          </a>
        ))}
      </nav>
      {groups.map((g) => {
        const group = g as unknown as SpomenGrupa;
        const names = group.names.map((n) => ({ ...n, href: resolveSpomenName(n, site.registry).href }));
        return <SpomenGroup key={g.slug} group={group} html={g.html} names={names} />;
      })}
      <Sources sources={sources} />
    </div>
  );
}
