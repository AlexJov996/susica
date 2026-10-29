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
