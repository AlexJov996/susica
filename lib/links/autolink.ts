import type { Entity, Registry } from "./registry";

// Wikilinks and automatic links (spec §6.2).
//
// Wikilinks are translated before markdown:  [[krstic/jordan]]  [[letopis:1455-defter|дефтер]]  [[Дојан бунар]]  [[!Марко]]
// Automatic links run on the rendered HTML: names, places, page titles and years that the registry knows,
// first occurrence per paragraph, never inside an existing link, a heading or a block quotation.
// A bare first name ("Јован") is only linked on a page that belongs to one house (scope), because outside it
// the same name means many people; elsewhere a person is linked by full name ("Јордан Крстић").

export interface AutolinkOptions {
  registry: Registry;
  scope?: { familySlug?: string };
  selfKey?: string;
  /** False where names have not been checked against the trees (documents): people are then never linked automatically. */
  people?: boolean;
}

export interface AutolinkResult {
  html: string;
  links: string[];
  unresolved: { text: string }[];
  ambiguous: { text: string; candidates: string[] }[];
}

// `![[photo]]` is a photo embed (lib/content/embeds.ts), not a link
const WIKILINK = /(?<!!)\[\[(!?)([^\]|]+?)(?:\|([^\]]+))?\]\]/g;
const PERSON_KEY = /^[a-z0-9-]+\/[a-z0-9-]+$/;

export function resolveTarget(target: string, registry: Registry): Entity | undefined {
  if (target.includes(":")) return registry.byKey(target);
  if (PERSON_KEY.test(target)) return registry.byKey(`person:${target}`);
  const year = registry.years().get(target);
  if (year) return year;
  const hits = registry.lookupAlias(target);
  return hits.length === 1 ? hits[0] : undefined;
}

export function translateWikilinks(md: string, registry: Registry): { md: string; unresolved: { text: string }[] } {
  const unresolved: { text: string }[] = [];
  const out = md.replace(WIKILINK, (_m, bang: string, target: string, label?: string) => {
    target = target.trim();
    // an opt-out stays plain through the automatic pass too (spec §6.2); autolink() drops the marker
    if (bang) return `<nolink>${label ?? target}</nolink>`;
    const entity = resolveTarget(target, registry);
    if (!entity) {
      unresolved.push({ text: target });
      return label ?? target;
    }
    if (entity.linkable === false) return label ?? entity.title;
    return `[${label ?? entity.title}](${entity.href})`;
  });
  return { md: out, unresolved };
}

const BLOCKED = new Set(["a", "h1", "h2", "h3", "h4", "h5", "h6", "blockquote", "code", "pre", "nolink"]);
const PARAGRAPH = new Set(["p", "li", "td", "th", "figcaption"]);
const YEAR = String.raw`\d{3,4}(?:\s?[–-]\s?\d{3,4})?`;
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const matcherCache = new WeakMap<Registry, Map<string, RegExp>>();

function aliasAllowed(e: Entity, alias: string, scope?: { familySlug?: string }): boolean {
  if (e.linkable === false || e.autolink === false) return false;
  if (/^\d/.test(alias)) return false; // years are matched separately
  if (e.kind !== "person") return alias.length >= 3;
  return alias.includes(" ") || (!!scope?.familySlug && e.familySlug === scope.familySlug);
}

function matcherFor(registry: Registry, scope?: { familySlug?: string }): RegExp {
  const key = scope?.familySlug ?? "";
  let byScope = matcherCache.get(registry);
  if (!byScope) matcherCache.set(registry, (byScope = new Map()));
  const cached = byScope.get(key);
  if (cached) return cached;
  const aliases = new Set<string>();
  for (const e of registry.entities) for (const a of e.aliases) if (aliasAllowed(e, a, scope)) aliases.add(a);
  const alt = [...aliases].sort((a, b) => b.length - a.length).map(escape).join("|");
  const re = new RegExp(String.raw`(?<![\p{L}\p{N}])(?:(${alt || "(?!)"})|(${YEAR}))(?![\p{L}\p{N}])`, "giu");
  byScope.set(key, re);
  return re;
}

export function autolink(html: string, opts: AutolinkOptions): AutolinkResult {
  const { registry, scope, selfKey, people = true } = opts;
  const re = matcherFor(registry, scope);
  const links = new Set<string>();
  const ambiguous: AutolinkResult["ambiguous"] = [];
  const depth = new Map<string, number>();
  let seen = new Set<string>();

  const blocked = () => [...BLOCKED].some((t) => (depth.get(t) ?? 0) > 0);

  const linkText = (text: string) =>
    text.replace(re, (m: string, alias?: string, year?: string) => {
      let entity: Entity | undefined;
      if (year) {
        const normalized = year.replace(/\s?[–-]\s?/, "–");
        // a range links only when it is itself a timeline point
        entity = registry.years().get(normalized);
      } else if (alias) {
        const hits = registry.lookupAlias(alias, scope).filter((e) => e.aliases.some((a) => a.toLocaleLowerCase("sr") === alias.toLocaleLowerCase("sr") && aliasAllowed(e, a, scope)));
        if (hits.length > 1) {
          ambiguous.push({ text: alias, candidates: hits.map((h) => h.key).sort() });
          return m;
        }
        entity = hits[0];
      }
      if (!entity || entity.key === selfKey || seen.has(entity.key)) return m;
      if (!people && entity.kind === "person") return m;
      seen.add(entity.key);
      links.add(entity.key);
      return `<a href="${entity.href}">${m}</a>`;
    });

  const out = html
    .split(/(<[^>]+>)/)
    .map((part) => {
      const tag = /^<(\/?)([a-zA-Z0-9]+)/.exec(part);
      if (tag) {
        const name = tag[2].toLowerCase();
        if (BLOCKED.has(name)) depth.set(name, (depth.get(name) ?? 0) + (tag[1] ? -1 : 1));
        if (!tag[1] && PARAGRAPH.has(name)) seen = new Set();
        return part;
      }
      return part && !blocked() ? linkText(part) : part;
    })
    .join("");

  return { html: out.replace(/<\/?nolink>/g, ""), links: [...links], unresolved: [], ambiguous };
}
