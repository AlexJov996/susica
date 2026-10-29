import type { House } from "./types";

export interface Clan {
  key: string;
  title: string;
}

// The order in which Krstić's book presents the houses.
export const CLANS: Clan[] = [
  { key: "RAJKOVCANI", title: "Рајковчани" },
  { key: "MARKOVCANI", title: "Марковчани" },
  { key: "OTHER_SERBIAN", title: "Остале српске куће" },
  { key: "ALBANIAN", title: "Албанске куће" },
  { key: "ROMA", title: "Ромске куће" },
];

/** Houses that have a tree, grouped by clan; houses without people have no page and are left out. */
export function groupHouses(houses: House[]): { clan: Clan; houses: House[] }[] {
  return CLANS.map((clan) => ({
    clan,
    houses: houses
      .filter((h) => h.clan === clan.key && h.people.length > 0)
      .sort((a, b) => (a.treeNumber ?? 1e9) - (b.treeNumber ?? 1e9) || a.surname.localeCompare(b.surname, "sr")),
  })).filter((g) => g.houses.length > 0);
}

/** "Јовановић — Глигорија"; a branch that only repeats the surname is dropped. */
export function houseTitle(h: Pick<House, "surname" | "branch">): string {
  return h.branch && h.branch !== h.surname ? `${h.surname} — ${h.branch}` : h.surname;
}

export const generations = (h: House) => (h.people.length ? Math.max(...h.people.map((p) => p.generation)) + 1 : 0);

/**
 * The surname to print after a person's name. None when the house joins several surnames (in the surname or in
 * the branch: „Аксић и Максимовић Стеве“, „Ивић - Трајковић“), and none for the overview rows of tree 12
 * (Мицић), where the book draws the founders of the other Марковчани houses.
 */
export function personSurname(h: Pick<House, "surname" | "branch"> & { treeNumber?: number | null }, person?: { generation: number }): string | null {
  const surnames = new Set(`${h.surname} ${h.branch ?? ""}`.split(/[\s,]+/).filter((w) => /ићи?$/u.test(w)));
  if (surnames.size > 1) return null;
  if (h.treeNumber === 12 && person && person.generation <= 2) return null;
  return h.surname;
}
