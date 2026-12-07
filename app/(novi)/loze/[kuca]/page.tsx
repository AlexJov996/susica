import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/page/Breadcrumbs";
import { KudaDalje } from "@/components/page/KudaDalje";
import { MentionedIn } from "@/components/page/MentionedIn";
import { NextPrev } from "@/components/page/NextPrev";
import { Sources } from "@/components/page/Sources";
import { GrowingTree } from "@/components/tree/GrowingTree";
import { Lineage } from "@/components/tree/Lineage";
import { MembersFold } from "@/components/tree/MembersFold";
import { MilicRecords } from "@/components/tree/MilicRecords";
import { loadHouse, loadHouses } from "@/lib/data/houses";
import { autolink } from "@/lib/links/autolink";
import type { KudaDaljeItem } from "@/lib/links/site";
import { getSite } from "@/lib/links/site";
import { buildHouseTree, displayName, houseParagraphs, paragraphsHtml, plural } from "@/lib/tree/build";
import { CLANS, generations, groupHouses, houseTitle } from "@/lib/tree/clans";
import { MILIC_BOOK, parseRecords, recordPages } from "@/lib/tree/records";

type Props = { params: Promise<{ kuca: string }> };

export async function generateStaticParams() {
  return (await loadHouses()).filter((h) => h.people.length).map((h) => ({ kuca: h.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const h = await loadHouse((await params).kuca);
  if (!h) return {};
  return { title: `${houseTitle(h)} — родословно стабло`, description: `Родословно стабло куће ${houseTitle(h)} из Сушице: ${h.people.length} ${plural(h.people.length, "особа", "особе", "особа")} у ${generations(h)} колена.` };
}

export default async function HousePage({ params }: Props) {
  const { kuca } = await params;
  const [house, houses, site] = await Promise.all([loadHouse(kuca), loadHouses(), getSite()]);
  const tree = house && buildHouseTree(house, house.people);
  if (!house || !tree) notFound();

  const key = `family:${house.slug}`;
  const description = autolink(paragraphsHtml(houseParagraphs(house.description)), { registry: site.registry, scope: { familySlug: house.slug }, selfKey: key });
  const clan = groupHouses(houses).find((g) => g.clan.key === house.clan)!;
  const i = clan.houses.findIndex((h) => h.slug === house.slug);
  const prev = clan.houses[i - 1];
  const next = clan.houses[i + 1];
  const more: KudaDaljeItem[] = [];
  if (next) more.push({ href: `/loze/${next.slug}`, title: houseTitle(next), why: "sledeca" });
  else if (prev) more.push({ href: `/loze/${prev.slug}`, title: houseTitle(prev), why: "prethodna" });
  const named = description.links.map((k) => site.registry.byKey(k)).find((e) => e?.kind === "person");
  if (named) more.push({ href: named.href, title: named.title, why: "iz-teksta" });
  const title = houseTitle(house);
  const sources = house.treeNumber ? [`Крста Г. Крстић, „Сушица код Грачанице“, 1998, стабло ${house.treeNumber}`] : [];
  const milicPages = recordPages(parseRecords(house.records));
  if (milicPages) sources.push(`${MILIC_BOOK}, ${milicPages}`);

  return (
    <article>
      <header className="px-[var(--margin)] pt-32 md:pt-40">
        <Breadcrumbs items={[{ href: "/", label: "Сушица" }, { href: "/loze", label: "Лозе" }, { label: title }]} />
        <p className="meta nums">
          {CLANS.find((c) => c.key === house.clan)?.title} · {house.people.length} {plural(house.people.length, "особа", "особе", "особа")} · {generations(house)} {plural(generations(house), "колено", "колена", "колена")}
          {house.founderName ? ` · родоначелник ${displayName(house.founderName)}` : ""}
        </p>
      </header>
      <GrowingTree data={tree} title={title} houseName={title} email={process.env.SITE_CONTACT_EMAIL} headingLevel={1} />
      <div className="px-[var(--margin)]">
        {description.html && (
          <section aria-labelledby="o-kuci" className="mt-20">
            <h2 id="o-kuci" className="text-[clamp(1.75rem,3vw,2.25rem)]">О кући</h2>
            <div className="prose-film mt-6" dangerouslySetInnerHTML={{ __html: description.html }} />
          </section>
        )}
        <section aria-labelledby="clanovi" className="mt-20 max-w-[64ch]">
          <MembersFold count={house.people.length}>
            <Lineage data={tree} />
          </MembersFold>
        </section>
        <MilicRecords records={house.records} registry={site.registry} />
        <Sources sources={sources} />
        <MentionedIn refs={site.backlinks.get(key) ?? []} />
        <NextPrev
          prev={prev && { href: `/loze/${prev.slug}`, label: "Претходна кућа", title: houseTitle(prev) }}
          next={next && { href: `/loze/${next.slug}`, label: "Следећа кућа", title: houseTitle(next) }}
        />
      </div>
      <KudaDalje items={more} />
    </article>
  );
}
