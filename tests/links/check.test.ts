import { join } from "node:path";
import { expect, test } from "vitest";
import { checkSite } from "@/lib/links/check";
import { assembleSite } from "@/lib/links/site";
import { input, tacka } from "./fixtures";

const photosDir = join(__dirname, "../fixtures/photos");
const people = { families: input.families, people: input.people };
const check = (pages: ReturnType<typeof tacka>[]) => checkSite(assembleSite(people, pages), { photosDir });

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
  const site = assembleSite(people, [tacka("1455-defter", "Дефтер", 1455, 1, { bodyMd: "Јордан Крстић." })]);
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
