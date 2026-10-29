import type { HousePerson, TreeNode } from "./types";

// A word in capitals only (at least two letters) — the book prints some founders that way.
const SHOUTED = /^[\p{Lu}]{2,}$/u;

/** Display form of a name: words written entirely in capitals get title case, everything else is kept. */
export function displayName(s: string): string {
  return s.replace(/[\p{L}]+/gu, (w) => (SHOUTED.test(w) ? w[0] + w.slice(1).toLocaleLowerCase("sr") : w));
}

export function yearsLabel(birth: number | null, death: number | null): string | undefined {
  if (birth == null && death == null) return undefined;
  return `${birth ?? ""}–${death ?? ""}`;
}

/** "Магда (1820–1900)": the spouse as the book gives them. */
export function spouseLabel(p: { spouseName: string | null; spouseBirth: number | null; spouseDeath: number | null }): string | undefined {
  if (!p.spouseName) return undefined;
  const years = yearsLabel(p.spouseBirth, p.spouseDeath);
  return years ? `${displayName(p.spouseName)} (${years})` : displayName(p.spouseName);
}

/** The house description as paragraphs; the wiki source carries some breaks as a literal "\n\n". */
export function houseParagraphs(description: string | null): string[] {
  if (!description) return [];
  return description
    .replace(/\\n/g, "\n")
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}

const order = (a: HousePerson, b: HousePerson) => a.siblingOrder - b.siblingOrder || a.name.localeCompare(b.name, "sr");

/** The tree of one house; several founders hang under a house root that is not a person. */
export function buildHouseTree(house: { surname: string; slug: string }, people: HousePerson[]): TreeNode | null {
  if (!people.length) return null;
  const ids = new Set(people.map((p) => p.id));
  const kids = new Map<string | null, HousePerson[]>();
  for (const p of people) {
    const parent = p.parentId && ids.has(p.parentId) ? p.parentId : null;
    kids.set(parent, [...(kids.get(parent) ?? []), p]);
  }
  const node = (p: HousePerson): TreeNode => {
    const n: TreeNode = { id: p.id, name: displayName(p.name), href: `/loze/${house.slug}/${p.slug}`, children: (kids.get(p.id) ?? []).sort(order).map(node) };
    const years = yearsLabel(p.birthYear, p.deathYear);
    if (years) n.years = years;
    const spouse = spouseLabel(p);
    if (spouse) n.spouse = spouse;
    return n;
  };
  const roots = (kids.get(null) ?? []).sort(order).map(node);
  return roots.length === 1 ? roots[0] : { id: `house:${house.slug}`, name: house.surname, house: true, children: roots };
}

/** Serbian noun form for a count: 1, 21 → one; 2–4, 22–24 → few; everything else, 11–14 included → many. */
export function plural(n: number, one: string, few: string, many: string): string {
  const d = n % 10;
  const h = n % 100;
  if (d === 1 && h !== 11) return one;
  if (d >= 2 && d <= 4 && (h < 12 || h > 14)) return few;
  return many;
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Plain-text paragraphs as HTML, ready for autolinking; a "### " line is a subheading (the book's sub-houses). */
export function paragraphsHtml(paragraphs: string[]): string {
  return paragraphs.map((p) => (p.startsWith("### ") ? `<h3>${esc(p.slice(4).trim())}</h3>` : `<p>${esc(p)}</p>`)).join("\n");
}
