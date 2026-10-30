/**
 * What an admin may edit in a wiki file's frontmatter beyond title, summary, sources and hero (phase 6c), and how.
 * The schema follows lib/content/types.ts; the loaders' `validate` stays the judge of what the site accepts.
 */

type Base = { key: string; label: string; hint?: string; required?: boolean; /** a yes/no whose missing key means yes (autolink) */ defaultOn?: boolean };
export type Target = "place" | "document" | "person" | "page";
export type ScalarSpec = Base &
  (
    | { kind: "text" | "longtext" | "number" | "year" | "bool" | "photo" }
    | { kind: "select"; options: [string | number, string][] }
    | { kind: "target"; of: Target }
  );
export type Spec = ScalarSpec | (Base & { kind: "coords" }) | (Base & { kind: "list"; item: ScalarSpec }) | (Base & { kind: "records"; fields: ScalarSpec[] }) | (Base & { kind: "table" });

/** Keys nobody edits in the admin: identity, history, and the order pages keep in their collection. */
export const NOT_EDITABLE = ["type", "slug", "created", "updated", "order", "reread", "tags", "status"];

const text = (key: string, label: string, more: Partial<Base> = {}): ScalarSpec => ({ key, label, kind: "text", ...more });
const list = (key: string, label: string, item: ScalarSpec, more: Partial<Base> = {}): Spec => ({ key, label, kind: "list", item, ...more });
const target = (key: string, label: string, of: Target, more: Partial<Base> = {}): ScalarSpec => ({ key, label, kind: "target", of, ...more });
const bool = (key: string, label: string, hint?: string): Spec => ({ key, label, kind: "bool", hint });

const related = list("related", "Види и", target("", "Страна", "page"), { hint: "Стране које „Куда даље“ нуди на крају ове." });
const aliases = list("aliases", "Друга имена", text("", "Име"), { hint: "Како се ово још зове у тексту; сајт и та имена повезује." });
const places = list("places", "Места у атару", target("", "Место", "place"));
const persons = list("persons", "Особе из стабала", target("", "Особа", "person"));
const autolink: Spec = { ...bool("autolink", "Повезуј самостално", "Искључите за наслове који су обичне речи (Кућа, Липе): тада води само веза коју неко ручно дода."), defaultOn: true };
const cin = (key = "cin", label = "Чин"): ScalarSpec => ({ key, label, kind: "select", options: [1, 2, 3, 4, 5, 6].map((n) => [n, `${n}. чин`]), required: true });

const BY_TYPE: Record<string, Spec[]> = {
  tacka: [
    { key: "year", label: "Година", kind: "year", required: true, hint: "Број (1455) или распон као текст (1315–1321)." },
    text("yearLabel", "Година како се исписује", { required: true }),
    bool("onHome", "На почетној страни"),
    places,
    list("documents", "Документи", target("", "Документ", "document")),
    persons,
    related,
    aliases,
  ],
  mesto: [
    { key: "kind", label: "Врста", kind: "select", options: [["voda", "Вода"], ["brdo", "Брдо"], ["potez", "Потез"], ["objekat", "Објекат"]], required: true },
    { key: "coords", label: "Положај на скици", kind: "coords", required: true, hint: "У процентима ширине и висине скице атара (0–100)." },
    bool("approx", "Положај је приближан", "Укључите када положај следи из описа у књизи, а не из имена на скици."),
    autolink,
    aliases,
    related,
  ],
  cin: [text("years", "Године", { required: true }), places, persons, related],
  tema: [autolink, related, aliases],
  licnost: [
    text("role", "Улога", { required: true }),
    { key: "born", label: "Рођен(а)", kind: "number" },
    { key: "died", label: "Умро/ла", kind: "number" },
    target("person", "Иста особа у стаблу", "person"),
    related,
    aliases,
  ],
  dokument: [
    { key: "year", label: "Година", kind: "year", required: true },
    bool("transcript", "Текст је препис из књиге", "Укључите само када текст стране јесте књигин препис документа."),
    { key: "image", label: "Факсимил", kind: "photo" },
    list("images", "Још страна факсимила", { key: "", label: "Слика", kind: "photo" }),
    related,
  ],
  spomen: [
    text("years", "Године", { required: true }),
    { key: "names", label: "Имена", kind: "records", required: true, fields: [text("name", "Име (презиме прво, како у књизи)", { required: true }), target("ref", "Особа у стаблу", "person"), text("note", "Напомена")] },
  ],
  tabela: [{ key: "table", label: "Табела", kind: "table" }],
};

const BY_PATH: Record<string, Spec[]> = {
  "wiki/recnik.md": [
    { key: "words", label: "Речи", kind: "records", required: true, fields: [text("word", "Реч", { required: true }), text("meaning", "Значење", { required: true }), target("vidi", "Види", "page")] },
  ],
  "wiki/atar/_atar.md": [
    list("route", "Пут литија", target("", "Место", "place")),
    { key: "names", label: "Имена без своје стране", kind: "records", fields: [text("name", "Име", { required: true }), { key: "text", label: "Шта књига каже", kind: "longtext", required: true }, text("source", "Извор", { required: true })] },
  ],
  "wiki/crkva/_crkva.md": [
    { key: "plan", label: "Делови основе", kind: "records", fields: [{ key: "part", label: "Део", kind: "select", options: [["oltar", "Олтар"], ["naos", "Наос"], ["pilastri", "Пиластри"]], required: true }, cin()] },
    { key: "people", label: "Људи цркве", kind: "records", fields: [text("name", "Име", { required: true }), text("role", "Ко је био", { required: true }), target("ref", "Особа у стаблу", "person"), cin()] },
    { key: "tokens", label: "Знамења", kind: "records", fields: [text("title", "Назив", { required: true }), { key: "photo", label: "Слика", kind: "photo", required: true }, cin(), { key: "text", label: "Опис", kind: "longtext", required: true }] },
  ],
  "wiki/o-knjigama.md": [],
};

export function specsFor(path: string, data: Record<string, unknown>): Spec[] {
  return BY_PATH[path] ?? BY_TYPE[String(data.type)] ?? [];
}

/** The keys a table spec stands for in the file. */
export const TABLE_KEYS = ["columns", "rows", "total", "notes", "chart", "istaknuto"];

/** The form's starting values: the file's, with empty lists for missing lists and the table's parts gathered. */
export function readValues(specs: Spec[], data: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const s of specs) {
    if (s.kind === "table") out.table = Object.fromEntries(TABLE_KEYS.filter((k) => data[k] !== undefined).map((k) => [k, data[k]]));
    else if (s.kind === "list" || s.kind === "records") out[s.key] = Array.isArray(data[s.key]) ? data[s.key] : [];
    else out[s.key] = data[s.key] ?? (s.defaultOn ? true : null);
  }
  return out;
}

/** Every picture a file's data names (a document's facsimiles, a church token's photo): published with the page. */
export function photoValues(specs: Spec[], data: Record<string, unknown>): string[] {
  const out: string[] = [];
  for (const s of specs) {
    const v = data[s.key];
    if (s.kind === "photo" && typeof v === "string") out.push(v);
    if (s.kind === "list" && s.item.kind === "photo" && Array.isArray(v)) out.push(...v.filter((x): x is string => typeof x === "string"));
    if (s.kind === "records" && Array.isArray(v)) for (const f of s.fields.filter((f) => f.kind === "photo")) for (const r of v) if (r && typeof r[f.key] === "string") out.push(r[f.key]);
  }
  return out;
}
