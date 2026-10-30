import { perOverlay } from "@/lib/content/wikiFs";
import { loadFamilyRows, type FamilyRow } from "./source";
import { assignPersonSlugs } from "@/lib/parser/personSlug";

export interface FamilyRef {
  slug: string;
  surname: string;
  branch: string | null;
  clan: string;
}

export interface PersonRef {
  id: string;
  slug: string;
  name: string;
  familySlug: string;
  birthYear: number | null;
  deathYear: number | null;
  parentId: string | null;
}

/**
 * Every house and every person with a stable URL slug. Slugs are computed here, at read time, from the
 * wiki's rows (spec §4.4) instead of being stored, because the only database is shared with the live site.
 */
export const loadPeopleIndex = perOverlay(async (): Promise<{ families: FamilyRef[]; people: PersonRef[] }> => {
  const families = await loadFamilyRows();

  const people: PersonRef[] = [];
  for (const f of families) {
    const slugs = personSlugs(f.people);
    f.people.forEach((p, i) => people.push({ ...p, slug: slugs[i], familySlug: f.slug }));
  }
  return { families: families.map(({ slug, surname, branch, clan }) => ({ slug, surname, branch, clan })), people };
});

/** The URL slug of each person of one house, in the order given (the house row's order). */
export function personSlugs(people: FamilyRow["people"]): string[] {
  const temp = new Map(people.map((p, i) => [p.id, i]));
  const slugs = assignPersonSlugs(people.map((p, i) => ({ tempId: i, name: p.name, birthYear: p.birthYear, parentTempId: p.parentId ? temp.get(p.parentId) ?? null : null })));
  return people.map((_, i) => slugs.get(i)!);
}
