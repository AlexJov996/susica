import type { Registry } from "@/lib/links/registry";
import type { SpomenIme } from "./types";

/**
 * Where a name on a memorial list leads (spec §4.5): to the person when the tree confirms them (`ref`), else to the
 * house when the surname (the first word, as the books print the lists) names exactly one house, else nowhere.
 */
export function resolveSpomenName(entry: SpomenIme, registry: Registry): { href?: string; via: "person" | "house" | "none" } {
  if (entry.ref) {
    const person = registry.byKey(`person:${entry.ref}`);
    return person ? { href: person.href, via: "person" } : { via: "none" };
  }
  const surname = entry.name.trim().split(/\s+/)[0];
  const houses = registry.entities.filter((e) => e.kind === "family" && e.title === surname);
  return houses.length === 1 ? { href: houses[0].href, via: "house" } : { via: "none" };
}
