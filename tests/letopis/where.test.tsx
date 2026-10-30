import { expect, test } from "vitest";
import { renderToString } from "react-dom/server";
import type { BasePage } from "@/lib/content/types";
import { Where } from "@/components/page/Where";
import { checkSite } from "@/lib/links/check";
import { assembleSite } from "@/lib/links/site";
import { homePlaces } from "@/components/home/Atar";

const mesto = (slug: string, title: string, kind = "objekat") =>
  ({ type: "mesto", slug, title, kind, coords: [50, 50], approx: true, collection: "atar", summary: "s", sources: ["x"], bodyMd: "[[letopis:1991-otkrice]]", bodyHtml: "", file: `${slug}.md` }) as unknown as BasePage;
const tacka = (places: string[]) =>
  ({ type: "tacka", slug: "1991-otkrice", title: "Откриће", year: 1991, yearLabel: "1991", order: 1, onHome: true, places, collection: "letopis", summary: "s", sources: ["x"], bodyMd: "[[atar:crkviste]]", bodyHtml: "", file: "t.md" }) as unknown as BasePage;

test("„Где“ lists the places of a page as links to the land", () => {
  const html = renderToString(<Where places={[{ slug: "crkviste", title: "Црквиште" }]} />);
  expect(html).toMatch(/Где/);
  expect(html).toMatch(/href="\/atar\/crkviste"[^>]*>Црквиште</);
  expect(renderToString(<Where places={[]} />)).toBe("");
});

test("a page naming a place that has no page is a link-check error", () => {
  const ok = assembleSite({ families: [], people: [] }, [mesto("crkviste", "Црквиште"), tacka(["crkviste"])], { linkPeople: false });
  expect(checkSite(ok, { photosDir: "." }).errors).toEqual([]);
  const bad = assembleSite({ families: [], people: [] }, [mesto("crkviste", "Црквиште"), tacka(["crkviste", "nema"])], { linkPeople: false });
  expect(checkSite(bad, { photosDir: "." }).errors.join("\n")).toMatch(/place "nema"/);
});

test("the home page shows eight places: those the letopis names first, then waters and hills", () => {
  const places = ["a", "b", "c", "d", "e", "f", "g", "h", "i", "j"].map((s, i) => ({ slug: s, title: s.toUpperCase(), kind: (["potez", "voda", "brdo", "objekat", "potez"] as const)[i % 5], coords: [5 + i * 9, 10 + (i % 3) * 30] as [number, number], approx: true, href: `/atar/${s}` }));
  const chosen = homePlaces(places, [["e"], ["a", "e"]]);
  expect(chosen).toHaveLength(8);
  expect(chosen.slice(0, 2).map((p) => p.slug)).toEqual(["e", "a"]);
  expect(chosen.slice(2, 5).every((p) => p.kind === "voda" || p.kind === "brdo")).toBe(true);
});
