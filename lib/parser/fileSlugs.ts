// The URL slug of every person of one family file, by bullet index, computed the way the site does
// (lib/data/source.ts sorts a house's people by tree order, lib/data/people.ts assigns the slugs in that order).
// Pure, so the tree editor can see which addresses an edit moves.
import { parseFamilyMarkdown } from "./parseFamily";
import { assignPersonSlugs } from "./personSlug";

/** Tree order: generation, then the order among siblings, then the name. The site's order for a house's people. */
export const byTree = (a: { generation: number; siblingOrder: number; name: string }, b: { generation: number; siblingOrder: number; name: string }) =>
  a.generation - b.generation || a.siblingOrder - b.siblingOrder || a.name.localeCompare(b.name, "sr");

/** Bullet index → slug, for the people of this family file. */
export function fileSlugs(text: string): Map<number, string> {
  const people = [...parseFamilyMarkdown("file.md", text).people].sort(byTree);
  return assignPersonSlugs(people.map((p) => ({ tempId: p.tempId, name: p.name, birthYear: p.birthYear, parentTempId: p.parentTempId })));
}
