import { cache } from "react";
import type { House } from "@/lib/tree/types";
import { loadPeopleIndex } from "./people";
import { loadFamilyRows } from "./source";

/** Every house with its people; person slugs come from the people index so pages and links always agree. */
export const loadHouses = cache(async (): Promise<House[]> => {
  const [index, families] = await Promise.all([loadPeopleIndex(), loadFamilyRows()]);
  const slugOf = new Map(index.people.map((p) => [p.id, p.slug]));
  return families.map(({ id: _id, ...f }) => ({ ...f, people: f.people.map((p) => ({ ...p, slug: slugOf.get(p.id)! })) }));
});

export const loadHouse = cache(async (slug: string): Promise<House | null> => (await loadHouses()).find((h) => h.slug === slug) ?? null);
