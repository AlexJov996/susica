import { join } from "node:path";
import { expect, test } from "vitest";
import { checkSite } from "@/lib/links/check";
import { assembleSite } from "@/lib/links/site";
import { input, tacka } from "./fixtures";

const photosDir = join(__dirname, "../fixtures/photos");
const people = { families: input.families, people: input.people };
const check = (pages: ReturnType<typeof tacka>[]) => checkSite(assembleSite(people, pages, { linkPeople: true }), { photosDir });

test("unresolved wikilink is an error with file path", () => {
  const r = check([tacka("1455-defter", "Дефтер", 1455, 1, { bodyMd: "Види [[Непостојећи]] и Јордан Крстић.", file: "wiki/letopis/1455-defter.md" })]);
  expect(r.errors).toContainEqual(expect.stringContaining("wiki/letopis/1455-defter.md: [[Непостојећи]]"));
});

test("page with no outgoing links is an error", () => {
  const r = check([tacka("1455-defter", "Дефтер", 1455, 1, { bodyMd: "Само текст, без иједног имена." })]);
  expect(r.errors).toContainEqual(expect.stringContaining("no outgoing links"));
});

test("missing hero file is an error", () => {
  const r = check([tacka("1455-defter", "Дефтер", 1455, 1, { bodyMd: "Јордан Крстић.", hero: "jevtic/9-99.webp" })]);
  expect(r.errors).toContainEqual(expect.stringContaining("jevtic/9-99.webp"));
});

test("existing hero file is fine", () => {
  const r = check([tacka("1455-defter", "Дефтер", 1455, 1, { bodyMd: "Јордан Крстић.", hero: "jevtic/1-01.webp" })]);
  expect(r.errors).toEqual([]);
});

test("ambiguous name is a warning", () => {
  const site = assembleSite(people, [tacka("1455-defter", "Дефтер", 1455, 1, { bodyMd: "Јордан Крстић." })], { linkPeople: true });
  site.pages.get("letopis:1455-defter")!.ambiguous.push({ text: "Јован", candidates: ["person:krstic/jovan-1860", "person:krstic/jovan-1912"] });
  const r = checkSite(site, { photosDir });
  expect(r.warnings).toContainEqual(expect.stringContaining("Јован"));
  expect(r.errors).toEqual([]);
});

test("embedded photo that does not exist is an error", () => {
  const r = check([tacka("1455-defter", "Дефтер", 1455, 1, { bodyMd: "Јордан Крстић.\n\n![[jevtic/7-77.webp]]" })]);
  expect(r.errors).toContainEqual(expect.stringContaining("jevtic/7-77.webp"));
});

test("embedded photo that exists is fine", () => {
  const r = check([tacka("1455-defter", "Дефтер", 1455, 1, { bodyMd: "Јордан Крстић.\n\n![[jevtic/1-01.webp]]" })]);
  expect(r.errors).toEqual([]);
});

import { checkHrefs, sourceHrefs } from "@/lib/links/check";

test("hrefs written in components must lead to a page or an enabled route", () => {
  const site = assembleSite(people, [tacka("1455-defter", "Дефтер", 1455, 1, { bodyMd: "Јордан Крстић." })], { linkPeople: true });
  const errors = checkHrefs(
    [
      { file: "components/home/WhatIs.tsx", href: "/letopis/1455-defter" },
      { file: "components/home/WhatIs.tsx", href: "/letopis" },
      { file: "components/home/WhatIs.tsx", href: "/letopis/1961-vrhunac" },
      { file: "components/home/WhatIs.tsx", href: "/loze" },
      { file: "components/home/WhatIs.tsx", href: "/photos/jevtic/1-01.webp" },
    ],
    site,
    ["/", "/letopis"],
  );
  expect(errors).toEqual([
    "components/home/WhatIs.tsx: link /letopis/1961-vrhunac does not lead to a page",
    "components/home/WhatIs.tsx: link /loze does not lead to a page",
  ]);
});

test("sourceHrefs finds JSX and object hrefs", () => {
  const src = `<Link href="/letopis/1321-povelja">x</Link> const a = { href: "/letopis", label: "Л" }; <a href={\`/letopis/\${t.slug}\`}>`;
  expect(sourceHrefs(src)).toEqual(["/letopis/1321-povelja", "/letopis"]);
});

test("hand-written links to houses and people count when the registry has them", () => {
  const site = assembleSite(people, [], { linkPeople: true });
  const errors = checkHrefs(
    [
      { file: "components/home/Loze.tsx", href: "/loze/krstic" },
      { file: "components/home/Loze.tsx", href: "/loze/krstic/jordan" },
      { file: "components/home/Loze.tsx", href: "/loze/nepostoji" },
    ],
    site,
    ["/", "/letopis", "/loze"],
  );
  expect(errors).toEqual(["components/home/Loze.tsx: link /loze/nepostoji does not lead to a page"]);
});

test("the church intro may only link people who exist and show photos that exist", async () => {
  const { checkCrkvaIntro } = await import("@/lib/links/check");
  const { assembleSite } = await import("@/lib/links/site");
  const site = assembleSite({ families: [{ slug: "krstic", surname: "Крстић", branch: null }], people: [{ slug: "milutin", name: "Милутин", familySlug: "krstic", birthYear: 1934 }] }, [], { linkPeople: true });
  const intro = (ref: string, photo: string) => ({ summary: "s", sources: ["x"], bodyHtml: "", plan: [], hero: photo, people: [{ name: "Милутин", role: "зидар", ref, cin: 5 }], tokens: [{ title: "Т", photo, cin: 1, text: "т" }] });
  const dir = process.cwd() + "/public/photos";
  expect(checkCrkvaIntro(intro("krstic/milutin", "jevtic/3-27.webp"), site, { photosDir: dir })).toEqual([]);
  const errors = checkCrkvaIntro(intro("krstic/milutin-1999", "jevtic/nema.webp"), site, { photosDir: dir }).join("\n");
  expect(errors).toMatch(/krstic\/milutin-1999/);
  expect(errors).toMatch(/jevtic\/nema\.webp/);
});
