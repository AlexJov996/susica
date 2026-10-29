import { expect, test, vi } from "vitest";
import type { BasePage } from "@/lib/content/types";
import type { PhotoMeta } from "@/lib/content/photos";

const base = { summary: "Сажетак.", sources: ["Јевтић 2020"], bodyHtml: "" };
const cols = [{ key: "godina", label: "Година", num: true }, { key: "zitelji", label: "Житељи", num: true }];
const pages = [
  { ...base, type: "tabela", collection: "brojevi", slug: "iseljeni", title: "Исељени", order: 2, columns: cols, rows: [{ godina: 1960, zitelji: 3 }], bodyMd: "Види [[letopis:1455-defter|дефтер]].", file: "b/i.md" },
  { ...base, type: "tabela", collection: "brojevi", slug: "popisi", title: "Пописи", order: 1, columns: cols, rows: [{ godina: 1948, zitelji: 575 }], chart: { kind: "line", x: "godina", y: ["zitelji"] }, bodyMd: "Пописи. [[letopis:1455-defter|1455]]", file: "b/p.md" },
  { ...base, type: "dokument", collection: "dokumenti", slug: "defter-1455", title: "Дефтер", order: 2, year: "1455", image: "jevtic/4-32.webp", transcript: false, bodyMd: "О дефтеру, [[letopis:1455-defter|1455]].", file: "d/d.md" },
  { ...base, type: "dokument", collection: "dokumenti", slug: "povelja-1321", title: "Повеља", order: 1, year: "1315–1321", transcript: true, bodyMd: "## Препис\n\n> Текст. <cite>Јевтић, 2020</cite>\n\n[[letopis:1455-defter|1455]]", file: "d/p.md" },
  { ...base, type: "tacka", collection: "letopis", slug: "1455-defter", title: "Турски дефтер", year: 1455, yearLabel: "1455", order: 3, onHome: true, documents: ["defter-1455"], hero: "jevtic/1-05.webp", bodyMd: "Дефтер [[dokumenti:defter-1455|дефтер]] и ![[jevtic/1-08.webp]]", file: "l/1455.md" },
  { ...base, type: "tema", collection: "zivot", slug: "kuca", title: "Кућа", order: 1, autolink: false, bodyMd: "Кућа. [[letopis:1455-defter|1455]]", file: "z/k.md" },
] as unknown as BasePage[];

vi.mock("@/lib/links/site", async (orig) => {
  const real = await orig<typeof import("@/lib/links/site")>();
  const site = real.assembleSite({ families: [], people: [] }, pages, { linkPeople: false });
  return { ...real, getSite: async () => site };
});
vi.mock("@/lib/content/load", async (orig) => ({
  ...(await orig<typeof import("@/lib/content/load")>()),
  loadRecnik: async () => ({
    summary: "Речи.",
    sources: ["Крстић 1998, стр. 211–212"],
    bodyMd: "Из књиге.",
    words: [
      { word: "орљак", meaning: "отворено ложиште", vidi: "zivot:kuca" },
      { word: "уздило", meaning: "позив на славу" },
    ],
  }),
  loadOKnjigama: async () => ({ title: "О књигама", summary: "Две књиге.", sources: ["Крстић 1998"], bodyMd: "## Крстић\n\n![[jevtic/1-05.webp]]\n\nВиди [[letopis:1455-defter|дефтер]]." }),
}));
const meta = (file: string, caption: string, source: string, skip = false): PhotoMeta => ({ file, caption, source, author: "", skip });
const registry = new Map(
  [
    meta("jevtic/2-05.webp", "Спортски терен", "Јевтић 2020, део 2"),
    meta("jevtic/1-05.webp", "Јужни део села", "Јевтић 2020, део 1"),
    meta("jevtic/1-08.webp", "Део поља", "Јевтић 2020, део 1"),
    meta("jevtic/5-01.webp", "", "Јевтић 2020, фото-прилог"),
    meta("jevtic/4-45.webp", "Ограда", "Јевтић 2020, део 4", true),
    meta("jevtic/3-09.webp", "", "Јевтић 2020, део 3"),
    meta("jevtic/4-32.webp", "Страница о Сушици", "Јевтић 2020, део 4"),
    meta("jevtic/3-27.webp", "Црква", "Јевтић 2020, део 3"),
  ].map((m) => [m.file, m]),
);
vi.mock("@/lib/content/photos", async (orig) => ({
  ...(await orig<typeof import("@/lib/content/photos")>()),
  loadPhotos: async () => registry,
  getPhoto: async (file?: string) => (file ? { ...(registry.get(file) ?? meta(file, "", "")), src: `/photos/${file}`, width: 800, height: 600 } : null),
}));
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NOT_FOUND");
  },
}));

const { galleryGroups } = await import("@/lib/content/gallery");
const { getSite } = await import("@/lib/links/site");
const { default: BrojeviPage } = await import("@/app/(novi)/brojevi/page");
const { default: DokumentiPage } = await import("@/app/(novi)/dokumenti/page");
const { default: DokumentPage } = await import("@/app/(novi)/dokumenti/[slug]/page");
const { default: GalerijaPage } = await import("@/app/(novi)/galerija/page");
const { default: RecnikPage } = await import("@/app/(novi)/recnik/page");
const { default: OKnjigamaPage } = await import("@/app/(novi)/o-knjigama/page");
const { default: TackaPage } = await import("@/app/(novi)/letopis/[slug]/page");

async function render(el: Promise<React.ReactElement> | React.ReactElement) {
  const { prerender } = await import("react-dom/static");
  const { prelude } = await prerender(await el);
  return new Response(prelude).text();
}

test("/brojevi shows its tables in order, each an anchored section with a jump link", async () => {
  const html = await render(BrojeviPage());
  expect(html).toMatch(/<section[^>]*id="popisi"[^]*<section[^>]*id="iseljeni"/);
  expect(html).toContain('href="#iseljeni"');
  expect(html).toContain('role="img"');
});

test("/dokumenti leads to both documents; a document without a transcript says so", async () => {
  const list = await render(DokumentiPage());
  expect([...list.matchAll(/href="\/dokumenti\/([a-z0-9-]+)"/g)].map((m) => m[1]).filter((v, i, a) => a.indexOf(v) === i)).toEqual(["povelja-1321", "defter-1455"]);
  const defter = await render(DokumentPage({ params: Promise.resolve({ slug: "defter-1455" }) }));
  expect(defter).toContain("Препис није дат у књизи.");
  expect(defter).toMatch(/jevtic(\/|%2F)4-32\.webp/);
  const povelja = await render(DokumentPage({ params: Promise.resolve({ slug: "povelja-1321" }) }));
  expect(povelja).not.toContain("Препис није дат у књизи.");
  await expect(render(DokumentPage({ params: Promise.resolve({ slug: "nema" }) }))).rejects.toThrow("NOT_FOUND");
});

test("the gallery groups by part of the book, drops skipped photos, names a captionless one and lists where each is used", async () => {
  const groups = galleryGroups(await getSite(), registry, [{ file: "jevtic/3-27.webp", href: "/crkva", title: "Црква" }]);
  expect(groups.map((g) => g.key)).toEqual(["1", "2", "3", "4p", "5"]);
  // a photo without a caption keeps its own source; it is not sent to the photo appendix
  expect(groups.flatMap((g) => g.photos).find((p) => p.file === "jevtic/3-09.webp")!.caption).toBe("");
  // facsimiles shown on document pages, and pictures of the church page, count as uses
  expect(groups.flatMap((g) => g.photos).find((p) => p.file === "jevtic/4-32.webp")!.usedIn.map((u) => u.href)).toEqual(["/dokumenti/defter-1455"]);
  expect(groups.flatMap((g) => g.photos).find((p) => p.file === "jevtic/3-27.webp")!.usedIn.map((u) => u.href)).toEqual(["/crkva"]);
  const all = groups.flatMap((g) => g.photos);
  expect(all.find((p) => p.file === "jevtic/4-45.webp")).toBeUndefined();
  expect(all.find((p) => p.file === "jevtic/5-01.webp")!.caption).toBe("");
  expect(all.find((p) => p.file === "jevtic/1-05.webp")!.usedIn.map((u) => u.href)).toEqual(["/letopis/1455-defter"]);
  expect(all.find((p) => p.file === "jevtic/1-08.webp")!.usedIn.map((u) => u.href)).toEqual(["/letopis/1455-defter"]);
  expect(all.find((p) => p.file === "jevtic/2-05.webp")!.usedIn).toEqual([]);
  const html = await render(GalerijaPage());
  expect(html).toContain('loading="lazy"');
  expect(html).toMatch(/Где се појављује[^]*href="\/letopis\/1455-defter"/);
});

test("/recnik keeps the book's order and links a word to the theme that tells it", async () => {
  const html = await render(RecnikPage());
  expect(html.indexOf("орљак")).toBeLessThan(html.indexOf("уздило"));
  expect(html).toMatch(/види:[^]*href="\/zivot\/kuca"/);
});

test("/o-knjigama renders its body through the site's links, with its pictures", async () => {
  const html = await render(OKnjigamaPage());
  expect(html).toContain('href="/letopis/1455-defter"');
  expect(html).not.toContain("![[");
  expect(html).toMatch(/<img[^>]*jevtic(\/|%2F)1-05\.webp/);
});

test("a letopis point shows its documents", async () => {
  const html = await render(TackaPage({ params: Promise.resolve({ slug: "1455-defter" }) }));
  expect(html).toMatch(/Документ[^]*href="\/dokumenti\/defter-1455"/);
});
