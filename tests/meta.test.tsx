import { renderToString } from "react-dom/server";
import { expect, test, vi } from "vitest";
import type { BasePage } from "@/lib/content/types";

const base = { summary: "Сажетак стране.", sources: ["x"], bodyHtml: "", file: "f.md" };
const pages = [
  { ...base, type: "tacka", collection: "letopis", slug: "1455-defter", title: "Турски дефтер", year: 1455, yearLabel: "1455", order: 1, onHome: true, hero: "jevtic/1-11.webp", bodyMd: "[[spomen:g|г]]" },
  { ...base, type: "spomen", collection: "spomen", slug: "g", title: "Група", order: 1, years: "x", names: [{ name: "Неко Нико" }], bodyMd: "[[letopis:1455-defter|1455]]" },
] as unknown as BasePage[];

vi.mock("@/lib/links/site", async (orig) => {
  const real = await orig<typeof import("@/lib/links/site")>();
  const site = real.assembleSite({ families: [{ slug: "krstic", surname: "Крстић", branch: null }], people: [{ slug: "jordan", name: "Јордан", familySlug: "krstic", birthYear: 1912 }] }, pages, { linkPeople: true });
  return { ...real, getSite: async () => site };
});

test("a page shares its title, summary and its own picture; without one it falls back to the site picture", async () => {
  const { pageMetadata, SITE_IMAGE } = await import("@/lib/content/meta");
  const m = pageMetadata({ title: "Турски дефтер", summary: "Сажетак.", hero: "jevtic/1-11.webp" }, "Летопис");
  expect(m.title).toBe("Турски дефтер · Летопис");
  expect(m.description).toBe("Сажетак.");
  expect(m.openGraph).toMatchObject({ title: "Турски дефтер · Летопис", description: "Сажетак.", locale: "sr_RS", images: ["/photos/jevtic/1-11.webp"] });
  expect(pageMetadata({ title: "А", summary: "Б" }, "Живот").openGraph?.images).toEqual([SITE_IMAGE]);
});

test("the site map lists the sections, every page with an address of its own, houses and people, but no anchors", async () => {
  const { siteUrls } = await import("@/app/sitemap");
  const urls = await siteUrls({ houses: [{ slug: "krstic", people: [{ slug: "jordan" }] }] });
  expect(urls).toContain("/letopis");
  expect(urls).toContain("/letopis/1455-defter");
  expect(urls).toContain("/loze/krstic");
  expect(urls).toContain("/loze/krstic/jordan");
  expect(urls.some((u) => u.includes("#"))).toBe(false);
  expect(new Set(urls).size).toBe(urls.length);
});

test("robots points to the site map", async () => {
  const { default: robots } = await import("@/app/robots");
  expect(robots().sitemap).toBe("https://susica.vercel.app/sitemap.xml");
});

test("a page that does not exist answers in Serbian and leads back into the site", async () => {
  const { NotFoundBody } = await import("@/components/page/NotFoundBody");
  const html = renderToString(NotFoundBody());
  expect(html).toContain("Ове стране нема");
  for (const href of ["/", "/letopis", "/loze"]) expect(html).toContain(`href="${href}"`);
});
