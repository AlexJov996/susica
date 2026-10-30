import { expect, test } from "vitest";
import type { BasePage } from "@/lib/content/types";
import { mapPlaces } from "@/lib/atar/places";
import { assembleSite } from "@/lib/links/site";

test("map points come from the place pages, by the Serbian alphabet, each leading to its page", () => {
  const mk = (slug: string, title: string) =>
    ({ type: "mesto", collection: "atar", slug, title, kind: "voda", coords: [1, 2], approx: true, summary: "s", sources: ["x"], bodyMd: "", bodyHtml: "", file: `${slug}.md` }) as unknown as BasePage;
  const site = assembleSite({ families: [], people: [] }, [mk("veletin", "Велетин"), mk("alcin", "Алчин")], { linkPeople: false });
  expect(mapPlaces(site).map((p) => [p.title, p.href])).toEqual([["Алчин", "/atar/alcin"], ["Велетин", "/atar/veletin"]]);
});

test("the home map leaves out a place that would sit on top of one already chosen", async () => {
  const { homePlaces } = await import("@/components/home/Atar");
  const p = (slug: string, x: number, y: number, kind: "voda" | "brdo" = "brdo") => ({ slug, title: slug, kind, coords: [x, y] as [number, number], approx: true, href: `/atar/${slug}` });
  const out = homePlaces([p("dojan", 50, 69, "voda"), p("brekce", 57, 66), p("veletin", 94, 30), p("rid", 39, 54)], [["dojan", "brekce"]], 8);
  expect(out.map((x) => x.slug)).toEqual(["dojan", "veletin", "rid"]);
});
