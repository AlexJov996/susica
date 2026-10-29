import { slugify } from "./slugify";

export interface SlugInput {
  tempId: number;
  name: string;
  birthYear?: number | null;
  parentTempId?: number | null;
}

/**
 * Deterministic URL slugs for the people of one house (spec §4.4): the bare name when it is unique,
 * then the birth year, then the parent's name, then a counter — only as many parts as it takes.
 * Input order decides the counter, so callers pass people in a stable order (generation, siblingOrder).
 */
export function assignPersonSlugs(people: SlugInput[]): Map<number, string> {
  const byId = new Map(people.map((p) => [p.tempId, p]));
  const out = new Map<number, string>();

  const groupBy = (items: SlugInput[], key: (p: SlugInput) => string) => {
    const g = new Map<string, SlugInput[]>();
    for (const p of items) g.set(key(p), [...(g.get(key(p)) ?? []), p]);
    return g;
  };

  const steps: ((p: SlugInput, base: string) => string)[] = [
    (p, base) => (p.birthYear ? `${base}-${p.birthYear}` : base),
    (p, base) => {
      const parent = p.parentTempId != null ? byId.get(p.parentTempId) : undefined;
      return parent ? `${base}-${slugify(parent.name)}` : base;
    },
  ];

  const resolve = (group: SlugInput[], base: string, step: number) => {
    if (group.length === 1) return void out.set(group[0].tempId, base);
    if (step >= steps.length) {
      group.forEach((p, i) => out.set(p.tempId, i === 0 ? base : `${base}-${i + 1}`));
      return;
    }
    const next = groupBy(group, (p) => steps[step](p, base));
    for (const [slug, members] of next) resolve(members, slug, step + 1);
  };

  for (const [base, group] of groupBy(people, (p) => slugify(p.name))) resolve(group, base, 0);
  return out;
}
