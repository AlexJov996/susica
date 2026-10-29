import { expect, test, vi } from "vitest";
import type { BasePage } from "@/lib/content/types";

const base = { sources: ["Јевтић 2020"], bodyHtml: "", summary: "Сажетак." };
const pages = [
  { ...base, type: "tema", collection: "zivot", slug: "jelo", title: "Јело", order: 2, bodyMd: "О јелу. [[zivot:kuca|кућа]]", file: "zivot/jelo.md" },
  { ...base, type: "tema", collection: "zivot", slug: "kuca", title: "Кућа", order: 1, bodyMd: "О кући. [[zivot:jelo|јело]]", file: "zivot/kuca.md" },
  { ...base, type: "licnost", collection: "ljudi", slug: "spasic", title: "Јосиф Спасић", order: 1, role: "свештеник и учитељ", born: 1874, died: 1960, bodyMd: "Прота.", file: "ljudi/spasic.md" },
  { ...base, type: "licnost", collection: "ljudi", slug: "krsta-filic", title: "Крста Филић", order: 2, role: "писац", person: "filic/krsta-1925", bodyMd: "Писац.", file: "ljudi/krsta-filic.md" },
  { ...base, type: "spomen", collection: "spomen", slug: "internirani-nemacka", title: "Интернирани у Немачку", order: 2, years: "1943–1945", bodyMd: "> Списак. <cite>Крстић, 1998</cite>", file: "spomen/n.md",
    names: [{ name: "Филић Јован" }, { name: "Велић Драгутин", note: "код Јевтића: Велић Д." }, { name: "Филић Крста", ref: "filic/krsta-1925" }] },
  { ...base, type: "spomen", collection: "spomen", slug: "balkanski-ratovi", title: "Балкански ратови", order: 1, years: "1912–1913", bodyMd: "Учесници.", file: "spomen/b.md", names: [{ name: "Аксић Кота" }] },
] as unknown as BasePage[];

vi.mock("@/lib/links/site", async (orig) => {
  const real = await orig<typeof import("@/lib/links/site")>();
  const site = real.assembleSite(
    { families: [{ slug: "filic", surname: "Филић", branch: null }], people: [{ slug: "krsta-1925", name: "Крста", familySlug: "filic", birthYear: 1925 }] },
    pages,
    { linkPeople: true },
  );
  return { ...real, getSite: async () => site };
});
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NOT_FOUND");
  },
}));

const { default: ZivotPage } = await import("@/app/(novi)/zivot/page");
const { default: TemaPage } = await import("@/app/(novi)/zivot/[tema]/page");
const { default: LjudiPage } = await import("@/app/(novi)/ljudi/page");
const { default: OsobaPage } = await import("@/app/(novi)/ljudi/[osoba]/page");
const { default: SpomenPage } = await import("@/app/(novi)/spomen/page");

async function render(el: Promise<React.ReactElement> | React.ReactElement) {
  const { prerender } = await import("react-dom/static");
  const { prelude } = await prerender(await el);
  return new Response(prelude).text();
}

test("/zivot leads to the themes in their order", async () => {
  const html = await render(ZivotPage());
  const order = [...html.matchAll(/href="\/zivot\/([a-z]+)"/g)].map((m) => m[1]);
  expect([...new Set(order)]).toEqual(["kuca", "jelo"]);
});

test("a theme page has crumbs and leads to its neighbour", async () => {
  const html = await render(TemaPage({ params: Promise.resolve({ tema: "kuca" }) }));
  expect(html).toMatch(/href="\/zivot"[^>]*>Живот</);
  expect(html).toMatch(/href="\/zivot\/jelo"/);
});

test("/ljudi shows years and role; a personality in a tree leads there", async () => {
  const list = await render(LjudiPage());
  expect(list).toContain("1874–1960");
  expect(list).toContain("свештеник и учитељ");
  const page = await render(OsobaPage({ params: Promise.resolve({ osoba: "krsta-filic" }) }));
  expect(page).toMatch(/У стаблу[^]*href="\/loze\/filic\/krsta-1925"/);
});

test("/spomen: one section per group, jump links, names in the book's order, linked where they lead somewhere", async () => {
  const html = await render(SpomenPage());
  expect(html).toMatch(/<section[^>]*id="balkanski-ratovi"[^]*<section[^>]*id="internirani-nemacka"/);
  expect(html).toContain('href="#internirani-nemacka"');
  const group = html.slice(html.indexOf('id="internirani-nemacka"'));
  const names = [...group.matchAll(/(Филић Јован|Велић Драгутин|Филић Крста)/g)].map((m) => m[1]);
  expect(names.slice(0, 3)).toEqual(["Филић Јован", "Велић Драгутин", "Филић Крста"]);
  expect(group).toMatch(/href="\/loze\/filic"[^>]*>Филић Јован</);
  expect(group).toMatch(/href="\/loze\/filic\/krsta-1925"[^>]*>Филић Крста</);
  expect(group).not.toMatch(/<a [^>]*>Велић Драгутин</);
  expect(group).toContain("код Јевтића: Велић Д.");
  expect(html).toMatch(/<section[^>]*id="internirani-nemacka"[^>]*class="[^"]*scroll-mt-32|<section[^>]*class="[^"]*scroll-mt-32[^"]*"[^>]*id="internirani-nemacka"/);
});

test("an unknown slug is not found", async () => {
  await expect(render(TemaPage({ params: Promise.resolve({ tema: "nema" }) }))).rejects.toThrow("NOT_FOUND");
  await expect(render(OsobaPage({ params: Promise.resolve({ osoba: "nema" }) }))).rejects.toThrow("NOT_FOUND");
});
