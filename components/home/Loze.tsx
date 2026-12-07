import Link from "next/link";
import { GrowingTree } from "@/components/tree/GrowingTree";
import { loadHouses } from "@/lib/data/houses";
import { buildHouseTree, plural } from "@/lib/tree/build";
import { houseTitle } from "@/lib/tree/clans";

/** The Krstić tree (tree 1 in the book) grows on the homepage, with a way into every other house. */
export async function Loze() {
  const houses = (await loadHouses()).filter((h) => h.people.length);
  const krstic = houses.find((h) => h.slug === "krstic");
  const tree = krstic && buildHouseTree(krstic, krstic.people);
  if (!krstic || !tree) return null;
  const people = houses.reduce((a, h) => a + h.people.length, 0);
  const krsticHouses = houses.filter((h) => h.treeNumber).length;
  return (
    <section aria-labelledby="loze" className="pt-32">
      <div className="px-[var(--margin)]">
        <h2 id="loze" data-in-item className="text-[clamp(2.25rem,4vw,3.75rem)]">Лозе</h2>
        <p data-in-item className="mt-5 max-w-[52ch]">
          Крста Г. Крстић забележио је родословна стабла {krsticHouses} {plural(krsticHouses, "куће", "куће", "кућа")}; са записима Радована С. Милића у стаблима {houses.length} {plural(houses.length, "куће", "куће", "кућа")} сада је {people} {plural(people, "име", "имена", "имена")}. Прво међу њима је стабло Крстића.
        </p>
      </div>
      <GrowingTree data={tree} title={houseTitle(krstic)} houseName={houseTitle(krstic)} email={process.env.SITE_CONTACT_EMAIL} />
      <p className="flex flex-wrap gap-x-8 gap-y-3 px-[var(--margin)]">
        <Link href="/loze/krstic" className="underline decoration-film-gold/60 underline-offset-4 hover:text-film-gold">Цела кућа Крстић</Link>
        <Link href="/loze" className="underline decoration-film-gold/60 underline-offset-4 hover:text-film-gold">Све куће</Link>
      </p>
    </section>
  );
}
