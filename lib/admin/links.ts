import type { Site } from "@/lib/links/site";

export type LinkChoice = { target: string; label: string; kind: string };

const KIND: Record<string, string> = { person: "особа", family: "кућа", place: "место", tacka: "летопис", licnost: "личност", dokument: "документ", page: "страна" };

/**
 * Up to 20 things a wikilink can lead to, matching the query in the title or an alias. The target is what the
 * wiki writes between [[ and |: `zivot:skola` for a page, `family:krstic` for a house, `krstic/jordan` for a person.
 */
export type Of = "place" | "document" | "person" | "page";

// what a data field may point at, and the form its value takes there (a place is its atar slug, …)
const OF: Record<Of, { keep: (key: string, kind: string) => boolean; value: (key: string) => string; key: (value: string) => string }> = {
  place: { keep: (k) => k.startsWith("atar:"), value: (k) => k.slice("atar:".length), key: (v) => `atar:${v}` },
  document: { keep: (k) => k.startsWith("dokumenti:"), value: (k) => k.slice("dokumenti:".length), key: (v) => `dokumenti:${v}` },
  person: { keep: (_k, kind) => kind === "person", value: (k) => k.slice("person:".length), key: (v) => `person:${v}` },
  page: { keep: (_k, kind) => kind !== "person", value: (k) => k, key: (v) => v },
};

/** The title of a data field's current value, or null when it leads nowhere. */
export function resolveChoice(site: Site, of: Of, value: string): string | null {
  const e = site.registry.byKey(OF[of].key(value));
  return e ? (e.kind === "person" ? personLabel(e, site) : e.title) : null;
}

export function linkChoices(site: Site, q: string, of?: Of): LinkChoice[] {
  const needle = q.trim().toLocaleLowerCase("sr");
  if (needle.length < 2) return [];
  const hits = site.registry.entities.filter((e) => e.linkable !== false && (!of || OF[of].keep(e.key, e.kind)) && [e.title, ...e.aliases].some((n) => n.toLocaleLowerCase("sr").includes(needle)));
  const starts = (t: string) => (t.toLocaleLowerCase("sr").startsWith(needle) ? 0 : 1);
  return hits
    .sort((a, b) => starts(a.title) - starts(b.title) || a.title.localeCompare(b.title, "sr"))
    .slice(0, 20)
    .map((e) => ({
      target: of ? OF[of].value(e.key) : e.kind === "person" ? e.key.replace(/^person:/, "") : e.key,
      label: e.kind === "person" ? personLabel(e, site) : e.title,
      kind: KIND[e.kind] ?? e.kind,
    }));
}

/** A tree person as an admin recognises them: full name, year of birth and house („Крста Крстић, 1928. · кућа Крстић“). */
function personLabel(e: Site["registry"]["entities"][number], site: Site): string {
  const full = e.aliases.find((a) => a.startsWith(`${e.title} `) && !/\d/.test(a)) ?? e.title;
  const year = e.aliases.map((a) => /(\d{3,4})$/.exec(a)?.[1]).find(Boolean);
  const house = e.familySlug ? site.registry.byKey(`family:${e.familySlug}`)?.title : undefined;
  return `${full}${year ? `, ${year}.` : ""}${house ? ` · кућа ${house}` : ""}`;
}
