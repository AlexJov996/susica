import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test } from "vitest";
import { censusRows } from "@/components/home/Census";
import { hrefFor, loadCollection, loadOKnjigama, loadRecnik } from "@/lib/content/load";
import type { BasePage, Dokument, Tabela } from "@/lib/content/types";
import { checkStandalone } from "@/lib/links/check";
import { assembleSite, renderInSite } from "@/lib/links/site";

function wiki(files: Record<string, string>): string {
  const root = mkdtempSync(join(tmpdir(), "p5b-"));
  for (const [path, body] of Object.entries(files)) {
    mkdirSync(join(root, path, ".."), { recursive: true });
    writeFileSync(join(root, path), body);
  }
  return root;
}

const tabela = (extra: string) => `---
type: tabela
title: Исељени
slug: iseljeni
summary: Кратко.
order: 1
sources: ["Крстић 1998, табела 13"]
columns:
  - { key: mesto, label: Место }
  - { key: porodice, label: Породице, num: true }
${extra}
---
Текст.
`;

test("a table row may only use its columns, and a charted column must be numeric", async () => {
  await expect(loadCollection("brojevi", wiki({ "brojevi/a.md": tabela("rows:\n  - { mesto: Ниш, kuce: 3 }") }))).rejects.toThrow(/a\.md.*kuce/);
  await expect(loadCollection("brojevi", wiki({ "brojevi/b.md": tabela("rows:\n  - { mesto: Ниш, porodice: 3 }\nchart: { kind: bar, x: porodice, y: [mesto] }") }))).rejects.toThrow(/b\.md.*mesto/);
  await expect(loadCollection("brojevi", wiki({ "brojevi/c.md": tabela("rows:\n  - { mesto: Ниш, porodice: 3 }\nchart: { kind: bar, x: mesto, y: [nema] }") }))).rejects.toThrow(/c\.md.*nema/);
});

test("the book's own sum is kept as printed, even when the rows add up to something else", async () => {
  const [t] = await loadCollection<Tabela>("brojevi", wiki({ "brojevi/d.md": tabela("rows:\n  - { mesto: Ниш, porodice: 3 }\n  - { mesto: Ковин, porodice: 95 }\ntotal: { mesto: СВЕГА, porodice: 99 }") }));
  expect(t.total).toEqual({ mesto: "СВЕГА", porodice: 99 });
  expect(t.rows).toHaveLength(2);
});

test("a table is a section of /brojevi, not a page", () => {
  expect(hrefFor("brojevi", "popisi")).toBe("/brojevi#popisi");
});

const dokument = (extra: string) => `---
type: dokument
title: Дефтер
slug: defter-1455
summary: Кратко.
order: 2
sources: ["Јевтић 2020, део 4"]
${extra}
---
Текст.
`;

test("a document needs its year and says whether the body is the book's transcript", async () => {
  await expect(loadCollection("dokumenti", wiki({ "dokumenti/a.md": dokument("transcript: true") }))).rejects.toThrow(/a\.md.*year/);
  await expect(loadCollection("dokumenti", wiki({ "dokumenti/b.md": dokument('year: "1455"') }))).rejects.toThrow(/b\.md.*transcript/);
  const [d] = await loadCollection<Dokument>("dokumenti", wiki({ "dokumenti/c.md": dokument('year: "1455"\ntranscript: false\nimage: jevtic/4-32.webp') }));
  expect(d).toMatchObject({ year: "1455", transcript: false, image: "jevtic/4-32.webp" });
});

const recnik = (words: string) => `---
title: Речник
summary: Мање познате речи.
sources: ["Крстић 1998, стр. 211–212"]
words:
${words}
---
Увод.
`;

test("the glossary keeps the book's order; every word needs a meaning", async () => {
  const r = await loadRecnik(wiki({ "recnik.md": recnik("  - { word: орљак, meaning: отворено ложиште }\n  - { word: бачица, meaning: домаћица, vidi: 'zivot:kuca' }") }));
  expect(r.words.map((w) => w.word)).toEqual(["орљак", "бачица"]);
  expect(r.words[1].vidi).toBe("zivot:kuca");
  await expect(loadRecnik(wiki({ "recnik.md": recnik("  - { word: трем }") }))).rejects.toThrow(/recnik\.md.*meaning/);
});

test("the books page loads its title, summary, sources and body", async () => {
  const o = await loadOKnjigama(wiki({ "o-knjigama.md": `---\ntitle: О књигама\nsummary: Две књиге.\nsources: ["Крстић 1998"]\n---\nТекст [[letopis:1455-defter|дефтер]].\n` }));
  expect(o).toMatchObject({ title: "О књигама", summary: "Две књиге." });
  expect(o.bodyMd).toContain("[[letopis:1455-defter");
});

const point = { type: "tacka", collection: "letopis", slug: "1455-defter", title: "Дефтер", year: 1455, yearLabel: "1455", order: 3, onHome: true, summary: "s", sources: ["x"], bodyMd: "", bodyHtml: "", file: "l.md" } as unknown as BasePage;

test("standalone files render through the site's links, and a dead wikilink is reported", () => {
  const site = assembleSite({ families: [], people: [] }, [point], { linkPeople: false });
  const ok = renderInSite("Види [[letopis:1455-defter|дефтер]].", site);
  expect(ok.html).toContain('href="/letopis/1455-defter"');
  const bad = renderInSite("Види [[letopis:nema]].", site);
  expect(checkStandalone("wiki/recnik.md", bad)).toEqual([expect.stringContaining("wiki/recnik.md: [[letopis:nema]]")]);
});

test("glossary words are not names the site links automatically", () => {
  const site = assembleSite({ families: [], people: [] }, [point], { linkPeople: false });
  expect(renderInSite("Стока је била код појате и трема.", site).html).not.toContain("/recnik");
});

test("the census counter reads the generic table rows", async () => {
  const [popisi] = await loadCollection<Tabela & { istaknuto: number[] }>("brojevi", join(process.cwd(), "wiki"));
  const rows = censusRows(popisi);
  const by = new Map(rows.map((r) => [r.godina, r.zitelji]));
  expect([by.get(1948), by.get(1961), by.get(1991)]).toEqual([575, 757, 614]);
  expect(popisi.istaknuto).toEqual([1948, 1961, 1991]);
});

test("names in a document are not linked to tree people automatically (nobody has confirmed them), houses still are", () => {
  const doc = { type: "dokument", collection: "dokumenti", slug: "popis-1912", title: "Попис 1912.", order: 3, year: "1912", transcript: true, summary: "s", sources: ["x"], bodyMd: "| | |\n|---|---|\n| Никола Стевић 5, | Јордан Крстић 3 |\n\nКућа Крстић.", bodyHtml: "", file: "d.md" } as unknown as BasePage;
  const theme = { type: "tema", collection: "zivot", slug: "kuca", title: "Кућа", order: 1, summary: "s", sources: ["x"], bodyMd: "Јордан Крстић је свирао.", bodyHtml: "", file: "z.md" } as unknown as BasePage;
  const site = assembleSite({ families: [{ slug: "krstic", surname: "Крстић", branch: null }], people: [{ slug: "jordan", name: "Јордан", familySlug: "krstic", birthYear: 1912 }] }, [doc, theme], { linkPeople: true });
  const html = site.pages.get("dokumenti:popis-1912")!.html;
  expect(html).not.toContain("/loze/krstic/jordan");
  expect(html).toContain('href="/loze/krstic"');
  expect(site.pages.get("zivot:kuca")!.html).toContain("/loze/krstic/jordan");
});
