import { displayName, spouseLabel, yearsLabel } from "./build";
import type { House, HousePerson } from "./types";

export interface Ref {
  href: string;
  name: string;
  years?: string;
}

export interface PersonView {
  person: HousePerson;
  name: string;
  years?: string;
  spouse?: string;
  /** What the book has in parentheses after the name, when it is not simply the spouse again. */
  bookNote?: string;
  parent?: Ref;
  /** parent → founder */
  line: Ref[];
  children: Ref[];
  siblings: Ref[];
  prevSibling?: Ref;
  nextSibling?: Ref;
  generation: number;
}

const order = (a: HousePerson, b: HousePerson) => a.siblingOrder - b.siblingOrder || a.name.localeCompare(b.name, "sr");

/** Everything the person page shows, read from one house. */
export function personView(house: House, slug: string): PersonView | null {
  const person = house.people.find((p) => p.slug === slug);
  if (!person) return null;
  const byId = new Map(house.people.map((p) => [p.id, p]));
  const ref = (p: HousePerson): Ref => {
    const r: Ref = { href: `/loze/${house.slug}/${p.slug}`, name: displayName(p.name) };
    const years = yearsLabel(p.birthYear, p.deathYear);
    if (years) r.years = years;
    return r;
  };
  const childrenOf = (id: string | null) => house.people.filter((p) => (p.parentId && byId.has(p.parentId) ? p.parentId : null) === id).sort(order);

  const line: Ref[] = [];
  for (let k = person.parentId ? byId.get(person.parentId) : undefined; k; k = k.parentId ? byId.get(k.parentId) : undefined) line.push(ref(k));

  const parentId = person.parentId && byId.has(person.parentId) ? person.parentId : null;
  // founders of one house are not siblings unless the book says so, so a founder has none
  const brood = parentId ? childrenOf(parentId) : [person];
  const i = brood.indexOf(person);
  const nickname = person.nickname?.trim();

  return {
    person,
    name: displayName(person.name),
    years: yearsLabel(person.birthYear, person.deathYear),
    spouse: spouseLabel(person),
    bookNote: nickname && nickname !== person.spouseName?.trim() ? nickname : undefined,
    parent: line[0],
    line,
    children: childrenOf(person.id).map(ref),
    siblings: brood.filter((p) => p !== person).map(ref),
    prevSibling: i > 0 ? ref(brood[i - 1]) : undefined,
    nextSibling: i < brood.length - 1 ? ref(brood[i + 1]) : undefined,
    generation: person.generation + 1,
  };
}
