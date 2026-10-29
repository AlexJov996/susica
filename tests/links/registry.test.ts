import { expect, test } from "vitest";
import type { BasePage } from "@/lib/content/types";
import { buildRegistry } from "@/lib/links/registry";
import { input } from "./fixtures";

const reg = buildRegistry(input);

test("person href is /loze/<kuca>/<slug>", () => {
  expect(reg.byKey("person:krstic/jordan")?.href).toBe("/loze/krstic/jordan");
});

test("tacka year range is reachable by the full range and its start year", () => {
  const years = reg.years();
  expect(years.get("1690")?.key).toBe("letopis:1690-seoba");
  expect(years.get("1737")).toBeUndefined(); // end years are not indexed (final review fix)
  expect(years.get("1690–1737")?.key).toBe("letopis:1690-seoba");
  expect(years.get("1455")?.href).toBe("/letopis/1455-defter");
});

test("lookupAlias('Јован') in krstic returns both Jovans", () => {
  const hits = reg.lookupAlias("Јован", { familySlug: "krstic" });
  expect(hits.map((e) => e.key).sort()).toEqual(["person:krstic/jovan-1860", "person:krstic/jovan-1912"]);
});

test("place aliases from frontmatter are indexed", () => {
  expect(reg.lookupAlias("Доњи бунар")[0]?.href).toBe("/atar/dojan-bunar");
  expect(reg.lookupAlias("Дојан бунар")[0]?.key).toBe("atar:dojan-bunar");
});

test("family is reachable by surname", () => {
  expect(reg.lookupAlias("Крстић")[0]?.href).toBe("/loze/krstic");
});

test("person alias with birth year is unique", () => {
  expect(reg.lookupAlias("Јован 1912").map((e) => e.key)).toEqual(["person:krstic/jovan-1912"]);
});

test("person is reachable by full name with the house surname", () => {
  expect(reg.lookupAlias("Јордан Крстић").map((e) => e.key)).toEqual(["person:krstic/jordan"]);
});

test("a house whose branch repeats the surname is found once, not twice", () => {
  const r = buildRegistry({ families: [{ slug: "jevtic-jevtic", surname: "Јевтић", branch: "Јевтић" }], people: [], pages: [] });
  expect(r.lookupAlias("Јевтић").map((e) => e.key)).toEqual(["family:jevtic-jevtic"]);
});

test("no full-name alias for a house that joins several surnames", () => {
  const r = buildRegistry({ families: [{ slug: "m", surname: "Максимовић", branch: "Аксић и Максимовић Стеве" }], people: [{ slug: "kota", name: "Кота", familySlug: "m" }], pages: [] });
  expect(r.lookupAlias("Кота Максимовић")).toEqual([]);
  expect(r.lookupAlias("Кота").length).toBe(1);
});

test("a place that is an ordinary word is not linked automatically, only through a wikilink", async () => {
  const { assembleSite } = await import("@/lib/links/site");
  const lipe: BasePage = { type: "mesto", slug: "lipe", title: "Липе", collection: "atar", summary: "s", sources: ["x"], bodyMd: "", bodyHtml: "", file: "lipe.md", autolink: false } as BasePage;
  const text = (md: string): BasePage => ({ type: "tacka", slug: "t", title: "Т", collection: "letopis", summary: "s", sources: ["x"], bodyMd: md, bodyHtml: "", file: "t.md", year: 1900, yearLabel: "1900", order: 1, onHome: false }) as BasePage;
  const plain = assembleSite({ families: [], people: [] }, [lipe, text("Ту су биле Липе и брест.")], { linkPeople: false });
  expect(plain.pages.get("letopis:t")!.html).not.toContain('href="/atar/lipe"');
  const wl = assembleSite({ families: [], people: [] }, [lipe, text("Ту су биле [[atar:lipe|Липе]].")], { linkPeople: false });
  expect(wl.pages.get("letopis:t")!.html).toContain('href="/atar/lipe"');
});

test("an alias that names two places is a link-check error", async () => {
  const { assembleSite } = await import("@/lib/links/site");
  const { checkSite } = await import("@/lib/links/check");
  const mk = (slug: string, title: string, aliases: string[]) => ({ type: "mesto", slug, title, collection: "atar", summary: "s", sources: ["x"], bodyMd: `[[letopis:t]]`, bodyHtml: "", file: `${slug}.md`, aliases }) as unknown as BasePage;
  const t = { type: "tacka", slug: "t", title: "Т", collection: "letopis", summary: "s", sources: ["x"], bodyMd: "[[atar:a]]", bodyHtml: "", file: "t.md", year: 1900, yearLabel: "1900", order: 1, onHome: false } as unknown as BasePage;
  const site = assembleSite({ families: [], people: [] }, [mk("a", "Дојан бунар", ["Доњи бунар"]), mk("b", "Доњи кладенац", ["Доњи бунар"]), t], { linkPeople: false });
  expect(checkSite(site, { photosDir: "." }).errors.join("\n")).toMatch(/Доњи бунар.*two places|Доњи бунар.*a.*b/);
});

test("places go by the Serbian alphabet, not by slug", async () => {
  const { assembleSite, collectionPages } = await import("@/lib/links/site");
  const mk = (slug: string, title: string) => ({ type: "mesto", slug, title, collection: "atar", summary: "s", sources: ["x"], bodyMd: "", bodyHtml: "", file: `${slug}.md` }) as unknown as BasePage;
  const site = assembleSite({ families: [], people: [] }, [mk("veletin", "Велетин"), mk("alcin", "Алчин"), mk("bozanka", "Божанка"), mk("cuka", "Чука"), mk("djurdj", "Ђурђево")], { linkPeople: false });
  expect(collectionPages(site, "atar").map((p) => p.title)).toEqual(["Алчин", "Божанка", "Велетин", "Ђурђево", "Чука"]);
});
