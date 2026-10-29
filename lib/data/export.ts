// A stable JSON snapshot of every house and person, taken before the seed replaces them (spec §5.6).
import type { HousePerson } from "@/lib/tree/types";

export interface FamilyWithPeople {
  slug: string;
  surname: string;
  branch: string | null;
  clan: string;
  founderName: string | null;
  description: string | null;
  treeNumber: number | null;
  pdfPages: string | null;
  people: Omit<HousePerson, "slug">[];
}

const sortKeys = (v: unknown): unknown =>
  Array.isArray(v) ? v.map(sortKeys) : v && typeof v === "object" ? Object.fromEntries(Object.keys(v as object).sort().map((k) => [k, sortKeys((v as Record<string, unknown>)[k])])) : v;

/** Houses by slug, people by generation, siblingOrder and name; keys sorted, so two exports of the same data are identical. */
export function serializeFamilies(families: FamilyWithPeople[]): string {
  const out = [...families]
    .sort((a, b) => a.slug.localeCompare(b.slug))
    .map((f) => ({ ...f, people: [...f.people].sort((a, b) => a.generation - b.generation || a.siblingOrder - b.siblingOrder || a.name.localeCompare(b.name, "sr") || a.id.localeCompare(b.id)) }));
  return JSON.stringify(sortKeys({ exportedAt: null, families: out }), null, 1) + "\n";
}
