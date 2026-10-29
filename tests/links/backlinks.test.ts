import { expect, test } from "vitest";
import { assembleSite, kudaDalje } from "@/lib/links/site";
import { input, tacka } from "./fixtures";

const pages = [
  tacka("1321-povelja", "Грачаничка повеља", "1315–1321", 1, { bodyMd: "Пре дефтера из 1455. године.", related: ["atar:dojan-bunar"] }),
  tacka("1455-defter", "Турски дефтер", 1455, 3, { bodyMd: "Домаћин [[krstic/jordan]] и Дојан бунар." }),
  tacka("1690-seoba", "Велика сеоба", "1690–1737", 5, { bodyMd: "После 1455. године.", hero: "jevtic/1-14.webp" }),
  input.pages.find((p) => p.collection === "atar")!,
];
const site = assembleSite({ families: input.families, people: input.people }, pages, { linkPeople: true });

test("backlinks list every page linking to entity", () => {
  const refs = site.backlinks.get("letopis:1455-defter") ?? [];
  expect(refs.map((r) => r.href).sort()).toEqual(["/letopis/1321-povelja", "/letopis/1690-seoba"]);
  expect(site.backlinks.get("person:krstic/jordan")?.[0]).toMatchObject({ href: "/letopis/1455-defter", title: "Турски дефтер", collection: "letopis" });
});

test("a page does not list itself as a backlink", () => {
  expect((site.backlinks.get("letopis:1455-defter") ?? []).some((r) => r.href === "/letopis/1455-defter")).toBe(false);
});

test("related adds vidi-i to kudaDalje", () => {
  const out = kudaDalje(site.pages.get("letopis:1321-povelja")!, site);
  expect(out).toContainEqual({ href: "/atar/dojan-bunar", title: "Дојан бунар", why: "vidi-i" });
});

test("kudaDalje returns at most 3 and prefers next in collection", () => {
  const out = kudaDalje(site.pages.get("letopis:1455-defter")!, site);
  expect(out.length).toBeLessThanOrEqual(3);
  expect(out[0]).toEqual({ href: "/letopis/1690-seoba", title: "Велика сеоба", why: "sledeca", hero: "jevtic/1-14.webp" });
  expect(out.some((o) => o.why === "iz-teksta")).toBe(true);
});

test("last page in a collection offers the previous one", () => {
  const out = kudaDalje(site.pages.get("letopis:1690-seoba")!, site);
  expect(out[0]).toMatchObject({ href: "/letopis/1455-defter", why: "prethodna" });
});

test("while family pages are off, person wikilinks stay plain text without an error", () => {
  const off = assembleSite({ families: input.families, people: input.people }, [tacka("1455-defter", "Дефтер", 1455, 3, { bodyMd: "Домаћин [[krstic/jordan|Јордан]] и Јордан Крстић, пре 1690." }), tacka("1690-seoba", "Сеоба", 1690, 5, { bodyMd: "После 1455." })], { linkPeople: false });
  const page = off.pages.get("letopis:1455-defter")!;
  expect(page.html).not.toContain("/loze/");
  expect(page.html).toContain("Домаћин Јордан");
  expect(page.unresolved).toEqual([]);
  expect(page.links).toContain("letopis:1690-seoba");
});
