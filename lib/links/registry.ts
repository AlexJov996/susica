import { personSurname } from "@/lib/tree/clans";
import type { BasePage, Collection, Licnost, Tacka } from "@/lib/content/types";
import { hrefFor } from "@/lib/content/load";

// Every thing on the site a text can point at, with the names it goes by (spec §6.1).

export type EntityKind = "person" | "family" | "place" | "tacka" | "licnost" | "dokument" | "page";

export interface Entity {
  kind: EntityKind;
  key: string;
  title: string;
  href: string;
  aliases: string[];
  familySlug?: string;
  year?: number | string;
  /** False while the entity's page does not exist yet: mentions resolve but render as plain text. */
  linkable?: boolean;
  /** False when the name is an ordinary word: only an explicit wikilink leads to it. */
  autolink?: boolean;
}

export interface RegistryInput {
  families: { slug: string; surname: string; branch?: string | null }[];
  people: { slug: string; name: string; familySlug: string; birthYear?: number | null }[];
  pages: BasePage[];
}

const KIND_BY_COLLECTION: Partial<Record<Collection, EntityKind>> = {
  letopis: "tacka",
  atar: "place",
  ljudi: "licnost",
  dokumenti: "dokument",
};

const norm = (s: string) => s.normalize("NFC").trim().toLocaleLowerCase("sr");

/**
 * The year strings that lead to a timeline point: the year as written, its label, and the year a range starts with.
 * "1690–1737" → ["1690–1737", "1690"]; 1455 → ["1455"]. A range's end year is not indexed: it is usually the start
 * of the next point ("1999–2007", "2007–2025"), and on its own it rarely means the range.
 */
export function yearAliases(year: number | string, label?: string): string[] {
  const out = new Set<string>([String(year)]);
  if (label) out.add(label);
  const start = String(year).match(/\d{3,4}/);
  if (start) out.add(start[0]);
  return [...out];
}

export class Registry {
  readonly entities: Entity[];
  private keyIndex = new Map<string, Entity>();
  private aliasIndex = new Map<string, Entity[]>();
  private yearIndex = new Map<string, Entity>();

  constructor(entities: Entity[]) {
    this.entities = entities;
    for (const e of entities) {
      this.keyIndex.set(e.key, e);
      for (const a of e.aliases) this.aliasIndex.set(norm(a), [...(this.aliasIndex.get(norm(a)) ?? []), e]);
      if (e.kind === "tacka" && e.year !== undefined) {
        for (const y of yearAliases(e.year, e.aliases[0])) if (!this.yearIndex.has(y)) this.yearIndex.set(y, e);
      }
    }
  }

  byKey(key: string): Entity | undefined {
    return this.keyIndex.get(key);
  }

  /** All entities that go by this name; a family scope narrows people to one house. */
  lookupAlias(alias: string, scope?: { familySlug?: string }): Entity[] {
    const hits = this.aliasIndex.get(norm(alias)) ?? [];
    if (!scope?.familySlug) return hits;
    const scoped = hits.filter((e) => e.kind !== "person" || e.familySlug === scope.familySlug);
    return scoped;
  }

  /** Year strings (single years, ranges, labels) → the timeline point they belong to. */
  years(): Map<string, Entity> {
    return this.yearIndex;
  }
}

export function buildRegistry(input: RegistryInput, { linkPeople = true }: { linkPeople?: boolean } = {}): Registry {
  const entities: Entity[] = [];

  for (const f of input.families) {
    entities.push({
      kind: "family",
      key: `family:${f.slug}`,
      title: f.surname,
      href: `/loze/${f.slug}`,
      aliases: [...new Set([f.surname, ...(f.branch ? [f.branch] : [])])],
      linkable: linkPeople,
    });
  }

  // a personality owns its name: in text „Крста Крстић“ means the personality's page, not one of the tree people
  // who share it (the one it claims through `person` keeps only the bare first name, for links inside its house)
  const licnosti = input.pages.filter((p) => p.collection === "ljudi");
  const claimed = new Set(licnosti.flatMap((p) => ((p as Licnost).person ? [(p as Licnost).person!] : [])));
  const taken = new Set(licnosti.flatMap((p) => [p.title, ...(p.aliases ?? [])]).map(norm));

  // a person's full name only where the house has one surname (lib/tree/clans personSurname)
  const surname = new Map(input.families.map((f) => [f.slug, personSurname({ surname: f.surname, branch: f.branch ?? null })]));
  for (const p of input.people) {
    const full = surname.get(p.familySlug) ? `${p.name} ${surname.get(p.familySlug)}` : null;
    entities.push({
      kind: "person",
      key: `person:${p.familySlug}/${p.slug}`,
      title: p.name,
      href: `/loze/${p.familySlug}/${p.slug}`,
      aliases: claimed.has(`${p.familySlug}/${p.slug}`) ? [p.name] : [p.name, ...(full ? [full] : []), ...(p.birthYear ? [`${p.name} ${p.birthYear}`] : [])].filter((a) => !taken.has(norm(a))),
      familySlug: p.familySlug,
      linkable: linkPeople,
    });
  }

  for (const page of input.pages) {
    const kind = KIND_BY_COLLECTION[page.collection] ?? "page";
    const t = page as Tacka;
    entities.push({
      kind,
      key: `${page.collection}:${page.slug}`,
      title: page.title,
      href: hrefFor(page.collection, page.slug),
      // a point is named in text by its year; its title is often an ordinary word ("Данас", "Окупација")
      aliases: kind === "tacka" ? [t.yearLabel] : [page.title, ...(page.aliases ?? [])],
      year: kind === "tacka" ? t.year : undefined,
      ...((page as { autolink?: boolean }).autolink === false ? { autolink: false } : {}),
    });
  }

  return new Registry(entities);
}
