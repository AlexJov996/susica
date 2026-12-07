import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/page/Breadcrumbs";
import { KudaDalje } from "@/components/page/KudaDalje";
import { MentionedIn } from "@/components/page/MentionedIn";
import { NextPrev } from "@/components/page/NextPrev";
import { PersonRecord } from "@/components/tree/MilicRecords";
import { PersonFacts } from "@/components/tree/PersonFacts";
import { loadHouse, loadHouses } from "@/lib/data/houses";
import { getSite, type KudaDaljeItem } from "@/lib/links/site";
import { houseTitle, personSurname } from "@/lib/tree/clans";
import { personView } from "@/lib/tree/person";

type Props = { params: Promise<{ kuca: string; osoba: string }> };

export async function generateStaticParams() {
  return (await loadHouses()).flatMap((h) => h.people.map((p) => ({ kuca: h.slug, osoba: p.slug })));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { kuca, osoba } = await params;
  const house = await loadHouse(kuca);
  const v = house && personView(house, osoba);
  if (!house || !v) return {};
  const surname = personSurname(house, v.person);
  return { title: `${v.name}${surname ? ` ${surname}` : ""}${v.years ? ` (${v.years})` : ""}`, description: `${v.name} из куће ${houseTitle(house)} у Сушици, ${v.generation}. колено${v.parent ? `, од ${v.parent.name}` : ""}.` };
}

export default async function PersonPage({ params }: Props) {
  const { kuca, osoba } = await params;
  const [house, site] = await Promise.all([loadHouse(kuca), getSite()]);
  const view = house && personView(house, osoba);
  if (!house || !view) notFound();

  const title = houseTitle(house);
  const email = process.env.SITE_CONTACT_EMAIL;
  const more: KudaDaljeItem[] = [];
  if (view.parent) more.push({ href: view.parent.href, title: view.parent.name, why: "prethodna", label: "Родитељ" });
  if (view.children[0]) more.push({ href: view.children[0].href, title: view.children[0].name, why: "sledeca", label: "Дете" });
  more.push({ href: `/loze/${house.slug}`, title: title, why: "vidi-i", label: "Кућа" });

  return (
    <article className="px-[var(--margin)] pt-32 md:pt-40">
      <Breadcrumbs items={[{ href: "/", label: "Сушица" }, { href: "/loze", label: "Лозе" }, { href: `/loze/${house.slug}`, label: title }, { label: view.name }]} />
      <h1 className="text-[clamp(3rem,7vw,6rem)]">
        {view.name}{personSurname(house, view.person) && <span className="text-film-muted"> {personSurname(house, view.person)}</span>}
      </h1>
      {view.years && <p className="nums mt-3 font-display text-[clamp(1.75rem,3vw,2.5rem)] text-film-gold">{view.years}</p>}
      <div className="mt-14">
        <PersonFacts view={view} />
      </div>
      {view.bookNote && <p className="meta mt-8 max-w-[64ch]">Уз име у стаблу стоји: ({view.bookNote}).</p>}
      <p className="meta mt-8 max-w-[64ch]">
        {house.treeNumber
          ? `Подаци из родословног стабла у књизи Крсте Г. Крстића „Сушица код Грачанице“ (1998), стабло ${house.treeNumber}${house.records ? ", допуњени и исправљени по записима Радована С. Милића (2024)" : ""}.`
          : "Подаци из записа Радована С. Милића „Записи о српским породицама из Добротина и Сушице“ (2024)."}
      </p>
      <PersonRecord records={house.records} person={`${house.slug}/${osoba}`} registry={site.registry} />
      <MentionedIn refs={site.backlinks.get(`person:${house.slug}/${osoba}`) ?? []} />
      {email && (
        <a
          href={`mailto:${email}?subject=${encodeURIComponent(`Сушица — ${view.name} (${title})`)}`}
          className="mt-12 inline-flex min-h-11 items-center rounded-full bg-film-gold px-5 text-base text-film-bg no-underline transition-[filter] hover:brightness-110"
        >
          Додај фотографију или причу
        </a>
      )}
      <NextPrev
        prev={view.prevSibling && { href: view.prevSibling.href, label: "Претходно", title: view.prevSibling.name }}
        next={view.nextSibling && { href: view.nextSibling.href, label: "Следеће", title: view.nextSibling.name }}
      />
      <div className="-mx-[var(--margin)]">
        <KudaDalje items={more} />
      </div>
    </article>
  );
}
