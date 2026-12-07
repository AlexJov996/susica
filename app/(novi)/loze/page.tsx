import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/page/Breadcrumbs";
import { TreeThumb } from "@/components/tree/TreeThumb";
import { loadHouses } from "@/lib/data/houses";
import { buildHouseTree, displayName, plural } from "@/lib/tree/build";
import { generations, groupHouses, houseTitle } from "@/lib/tree/clans";

export const metadata: Metadata = {
  title: "Лозе",
  description: "Родословна стабла сушичких кућа из књиге Крсте Г. Крстића, допуњена записима Радована С. Милића, свака особа са својом страном.",
};

export default async function LozePage() {
  const groups = groupHouses(await loadHouses());
  const houseCount = groups.reduce((a, g) => a + g.houses.length, 0);
  const people = groups.reduce((a, g) => a + g.houses.reduce((b, h) => b + h.people.length, 0), 0);
  return (
    <div className="px-[var(--margin)] pt-32 md:pt-40">
      <Breadcrumbs items={[{ href: "/", label: "Сушица" }, { label: "Лозе" }]} />
      <h1 className="max-w-[16ch] text-[clamp(2.75rem,6vw,5.5rem)]">{houseCount} {plural(houseCount, "кућа", "куће", "кућа")}, {people} {plural(people, "име", "имена", "имена")}</h1>
      <p className="mt-6 max-w-[52ch] text-[1.25rem] leading-[1.45]">
        Родословна стабла из књиге Крсте Г. Крстића (1998), допуњена и исправљена по записима Радована С. Милића (2024). Отворите кућу и стабло ће израсти, колено по колено; свака особа води на своју страну.
      </p>
      <nav aria-label="Родови" className="mt-10 flex flex-wrap gap-2">
        {groups.map((g) => (
          <a key={g.clan.key} href={`#${g.clan.key.toLowerCase()}`} className="rounded-full bg-film-surface px-4 py-2 text-base no-underline transition-colors hover:bg-[#2a231b]">
            {g.clan.title}
          </a>
        ))}
      </nav>
      {groups.map((g) => (
        <section key={g.clan.key} id={g.clan.key.toLowerCase()} className="mt-24 scroll-mt-28">
          <h2 className="text-[clamp(2rem,3.4vw,3rem)] text-film-muted">{g.clan.title}</h2>
          <ol className="mt-8 grid gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {g.houses.map((h) => {
              const tree = buildHouseTree(h, h.people)!;
              return (
                <li key={h.slug}>
                  <Link href={`/loze/${h.slug}`} className="group grid grid-cols-[minmax(0,1fr)_7.5rem] items-end gap-4 no-underline">
                    <div>
                      <span className="block font-display text-2xl leading-tight transition-colors group-hover:text-film-gold">{houseTitle(h)}</span>
                      {h.founderName && <span className="mt-2 block text-base">Родоначелник {displayName(h.founderName)}</span>}
                      <span className="meta nums mt-2 block">
                        {h.people.length} {plural(h.people.length, "особа", "особе", "особа")} · {generations(h)} {plural(generations(h), "колено", "колена", "колена")}{h.treeNumber ? ` · стабло ${h.treeNumber}` : ""}
                      </span>
                    </div>
                    <TreeThumb data={tree} className="h-auto w-full opacity-80 transition-opacity group-hover:opacity-100" />
                  </Link>
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </div>
  );
}
