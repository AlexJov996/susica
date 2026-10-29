import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test } from "vitest";
import { hrefFor, loadCollection } from "@/lib/content/load";
import { resolveSpomenName } from "@/lib/content/spomen";
import type { BasePage, Licnost, SpomenGrupa, Tema } from "@/lib/content/types";
import { checkSite } from "@/lib/links/check";
import { buildRegistry } from "@/lib/links/registry";
import { assembleSite } from "@/lib/links/site";

function wiki(files: Record<string, string>): string {
  const root = mkdtempSync(join(tmpdir(), "p5-"));
  for (const [path, body] of Object.entries(files)) {
    mkdirSync(join(root, path, ".."), { recursive: true });
    writeFileSync(join(root, path), body);
  }
  return root;
}

const tema = (slug: string, order: number | null, extra = "") => `---
type: tema
title: Тема ${slug}
slug: ${slug}
summary: Кратко.
${order === null ? "" : `order: ${order}`}
sources: ["Јевтић 2020, део 1"]
${extra}
---
Текст.
`;
const licnost = (slug: string, extra: string) => `---
type: licnost
title: Личност ${slug}
slug: ${slug}
summary: Кратко.
order: 1
sources: ["Јевтић 2020, део 2"]
${extra}
---
Текст.
`;
const spomen = (slug: string, names: string) => `---
type: spomen
title: Група ${slug}
slug: ${slug}
summary: Кратко.
order: 1
years: "1943–1945"
sources: ["Крстић 1998, стр. 50"]
${names}
---
Текст.
`;

test("themes load in order; a theme without order, or two with the same order, are refused", async () => {
  const ok = await loadCollection<Tema>("zivot", wiki({ "zivot/b.md": tema("b", 2), "zivot/a.md": tema("a", 1) }));
  expect(ok.map((t) => t.slug)).toEqual(["a", "b"]);
  await expect(loadCollection("zivot", wiki({ "zivot/x.md": tema("x", null) }))).rejects.toThrow(/x\.md.*order/);
  await expect(loadCollection("zivot", wiki({ "zivot/a.md": tema("a", 1), "zivot/b.md": tema("b", 1) }))).rejects.toThrow(/order 1/);
});

test("a personality needs a role, and its tree person is written kuca/slug", async () => {
  await expect(loadCollection("ljudi", wiki({ "ljudi/a.md": licnost("a", "") }))).rejects.toThrow(/a\.md.*role/);
  await expect(loadCollection("ljudi", wiki({ "ljudi/b.md": licnost("b", 'role: учитељ\nperson: "Krstic Krsta"') }))).rejects.toThrow(/b\.md.*person/);
  const [ok] = await loadCollection<Licnost>("ljudi", wiki({ "ljudi/c.md": licnost("c", "role: учитељ\nperson: krstic/krsta-1925\nborn: 1925") }));
  expect(ok).toMatchObject({ role: "учитељ", person: "krstic/krsta-1925", born: 1925 });
});

test("a memorial group needs years and names, each with a name", async () => {
  await expect(loadCollection("spomen", wiki({ "spomen/a.md": spomen("a", "names: []") }))).rejects.toThrow(/a\.md.*names/);
  await expect(loadCollection("spomen", wiki({ "spomen/b.md": spomen("b", "names:\n  - { note: без имена }") }))).rejects.toThrow(/b\.md.*name/);
  await expect(loadCollection("spomen", wiki({ "spomen/c.md": spomen("c", "names:\n  - { name: Аксић Данило, ref: Aksic }") }))).rejects.toThrow(/c\.md.*ref/);
  const [ok] = await loadCollection<SpomenGrupa>("spomen", wiki({ "spomen/d.md": spomen("d", "names:\n  - { name: Аксић Данило, note: само код Јевтића }") }));
  expect(ok.names).toEqual([{ name: "Аксић Данило", note: "само код Јевтића" }]);
});

test("a place whose autolink is not true or false is refused", async () => {
  const place = `---\ntype: mesto\ntitle: Липе\nslug: lipe\nsummary: К.\nkind: potez\ncoords: [1, 2]\napprox: true\nautolink: "no"\nsources: ["x"]\n---\nТекст.\n`;
  await expect(loadCollection("atar", wiki({ "atar/lipe.md": place }))).rejects.toThrow(/lipe\.md.*autolink/);
});

test("a memorial group has no page of its own: it is an anchor on /spomen", () => {
  expect(hrefFor("spomen", "internirani-nemacka")).toBe("/spomen#internirani-nemacka");
});

// ---- registry rules over a small site ----

const page = (p: Partial<BasePage> & Pick<BasePage, "slug" | "title" | "collection" | "type">): BasePage =>
  ({ summary: "s", sources: ["src"], bodyMd: "", bodyHtml: "", file: `${p.collection}/${p.slug}.md`, ...p }) as BasePage;

const families = [
  { slug: "krstic", surname: "Крстић", branch: null },
  { slug: "krstic-ivka", surname: "Крстић", branch: "Ивковићи" },
  { slug: "filic", surname: "Филић", branch: null },
  { slug: "aksic", surname: "Аксић", branch: null },
];
const people = [
  { slug: "krsta-1925", name: "Крста", familySlug: "filic", birthYear: 1925 },
  { slug: "danilo", name: "Данило", familySlug: "aksic", birthYear: null },
];

test("a personality takes over its tree person's full name, and the person page still points to it", () => {
  const krsta = page({ type: "licnost", collection: "ljudi", slug: "krsta-filic", title: "Крста Филић", person: "filic/krsta-1925", order: 1, role: "писац" } as Partial<Licnost> as Licnost);
  const text = page({ type: "tema", collection: "zivot", slug: "skola", title: "Школа", order: 1, bodyMd: "Крста Филић је писао о школи." } as Partial<Tema> as Tema);
  const site = assembleSite({ families, people }, [krsta, text], { linkPeople: true });
  const t = site.pages.get("zivot:skola")!;
  expect(t.html).toContain('<a href="/ljudi/krsta-filic">Крста Филић</a>');
  expect(t.ambiguous).toEqual([]);
  expect(site.backlinks.get("person:filic/krsta-1925")?.map((r) => r.href)).toContain("/ljudi/krsta-filic");
});

test("one man on two lists: his page is named by both groups, each by its anchor", () => {
  const g = (slug: string, order: number) =>
    page({ type: "spomen", collection: "spomen", slug, title: slug, order, years: "x", names: [{ name: "Аксић Данило", ref: "aksic/danilo" }] } as Partial<SpomenGrupa> as SpomenGrupa);
  const site = assembleSite({ families, people }, [g("internirani-albanija", 1), g("zarobljenici-drugi-rat", 2)], { linkPeople: true });
  expect(site.backlinks.get("person:aksic/danilo")?.map((r) => r.href).sort()).toEqual(["/spomen#internirani-albanija", "/spomen#zarobljenici-drugi-rat"]);
});

test("a name without a tree person leads to its house only when the surname names exactly one house", () => {
  const registry = buildRegistry({ families, people, pages: [] });
  expect(resolveSpomenName({ name: "Аксић Данило", ref: "aksic/danilo" }, registry)).toEqual({ href: "/loze/aksic/danilo", via: "person" });
  expect(resolveSpomenName({ name: "Филић Јован" }, registry)).toEqual({ href: "/loze/filic", via: "house" });
  expect(resolveSpomenName({ name: "Крстић Милан" }, registry)).toEqual({ via: "none" });
  expect(resolveSpomenName({ name: "Велић Драгутин" }, registry)).toEqual({ via: "none" });
});

test("an unknown tree person is an error; a name with no link at all is only reported", () => {
  const bad = page({ type: "licnost", collection: "ljudi", slug: "x", title: "Неко Нико", person: "nema/nikoga", order: 1, role: "r", bodyMd: "[[1455-defter]]" } as Partial<Licnost> as Licnost);
  const g = page({ type: "spomen", collection: "spomen", slug: "g", title: "Г", order: 1, years: "x", names: [{ name: "Велић Драгутин" }, { name: "Филић Јован" }] } as Partial<SpomenGrupa> as SpomenGrupa);
  const r = checkSite(assembleSite({ families, people }, [bad, g], { linkPeople: true }), { photosDir: join(__dirname, "../fixtures/photos") });
  expect(r.errors).toContainEqual(expect.stringContaining("nema/nikoga"));
  expect(r.warnings).toContainEqual(expect.stringContaining("Велић Драгутин"));
  expect(r.warnings.join("\n")).not.toContain("Филић Јован");
  // the group links its houses, so it is not a page without outgoing links
  expect(r.errors.join("\n")).not.toContain("spomen/g.md: no outgoing links");
});

test("a theme that is an ordinary word is not linked automatically", () => {
  const kuca = page({ type: "tema", collection: "zivot", slug: "kuca", title: "Кућа", order: 1, autolink: false } as Partial<Tema> as Tema);
  const t = page({ type: "tema", collection: "zivot", slug: "jelo", title: "Јело", order: 2, bodyMd: "У кући се јело. Кућа је била мала." } as Partial<Tema> as Tema);
  const site = assembleSite({ families: [], people: [] }, [kuca, t], { linkPeople: false });
  expect(site.pages.get("zivot:jelo")!.html).not.toContain("/zivot/kuca");
});

test("a personality's name wins over every tree person of the same name, not only the one it claims", () => {
  const twoKrstas = [...people, { slug: "krsta-1818", name: "Крста", familySlug: "filic", birthYear: 1818 }];
  const krsta = page({ type: "licnost", collection: "ljudi", slug: "krsta-filic", title: "Крста Филић", person: "filic/krsta-1925", order: 1, role: "писац" } as Partial<Licnost> as Licnost);
  const unclaimed = page({ type: "licnost", collection: "ljudi", slug: "danilo-aksic", title: "Данило Аксић", order: 2, role: "заробљеник" } as Partial<Licnost> as Licnost);
  const text = page({ type: "tema", collection: "zivot", slug: "skola", title: "Школа", order: 1, bodyMd: "Крста Филић је писао. Данило Аксић је био у ропству." } as Partial<Tema> as Tema);
  const site = assembleSite({ families, people: twoKrstas }, [krsta, unclaimed, text], { linkPeople: true });
  const t = site.pages.get("zivot:skola")!;
  expect(t.html).toContain('<a href="/ljudi/krsta-filic">Крста Филић</a>');
  expect(t.html).toContain('<a href="/ljudi/danilo-aksic">Данило Аксић</a>');
  expect(t.ambiguous).toEqual([]);
});
