import { expect, test } from "vitest";
import { buildRegistry } from "@/lib/links/registry";
import { autolink, translateWikilinks } from "@/lib/links/autolink";
import { renderMarkdown } from "@/lib/content/load";
import { input } from "./fixtures";

const registry = buildRegistry(input);
const md = (s: string) => renderMarkdown(translateWikilinks(s, registry).md);

test("wikilink to person becomes anchor", () => {
  expect(md("Поменут је [[krstic/jordan]] у књизи.")).toContain('<a href="/loze/krstic/jordan">Јордан</a>');
});

test("wikilink with label", () => {
  expect(md("Види [[letopis:1455-defter|дефтер]].")).toContain('<a href="/letopis/1455-defter">дефтер</a>');
});

test("opt-out keeps text", () => {
  const out = md("Неки [[!Марко]] из Сиринића.");
  expect(out).toContain("Неки Марко из Сиринића.");
  expect(out).not.toContain("<a");
});

test("unknown wikilink reported", () => {
  const r = translateWikilinks("Види [[Непостојећи]].", registry);
  expect(r.unresolved).toEqual([{ text: "Непостојећи" }]);
  expect(r.md).toContain("Непостојећи");
});

test("first occurrence per paragraph only", () => {
  const r = autolink("<p>Дојан бунар и опет Дојан бунар.</p><p>Дојан бунар.</p>", { registry });
  expect(r.html.match(/<a /g)).toHaveLength(2);
});

test("no link inside existing anchor or heading", () => {
  const r = autolink('<h2>Дојан бунар</h2><p><a href="/x">Дојан бунар</a></p>', { registry });
  expect(r.html).toBe('<h2>Дојан бунар</h2><p><a href="/x">Дојан бунар</a></p>');
});

test("ambiguous name not linked and reported", () => {
  const r = autolink("<p>Јован је имао браћу.</p>", { registry, scope: { familySlug: "krstic" } });
  expect(r.html).not.toContain("<a");
  expect(r.ambiguous[0]).toEqual({ text: "Јован", candidates: ["person:krstic/jovan-1860", "person:krstic/jovan-1912"] });
});

test("bare first name is not linked outside a house page", () => {
  const r = autolink("<p>Јордан је погинуо.</p>", { registry });
  expect(r.html).not.toContain("<a");
});

test("full name links outside a house page", () => {
  const r = autolink("<p>Јордан Крстић је погинуо 1944.</p>", { registry });
  expect(r.html).toContain('<a href="/loze/krstic/jordan">Јордан Крстић</a>');
  expect(r.links).toContain("person:krstic/jordan");
});

test("year range links to tacka", () => {
  const r = autolink("<p>Сеобе 1690–1737. године.</p>", { registry });
  expect(r.html).toContain('<a href="/letopis/1690-seoba">1690–1737</a>');
});

test("single year links to tacka", () => {
  const r = autolink("<p>По попису из 1455. године.</p>", { registry });
  expect(r.html).toContain('<a href="/letopis/1455-defter">1455</a>');
});

test("self key not linked", () => {
  const r = autolink("<p>Попис из 1455. године.</p>", { registry, selfKey: "letopis:1455-defter" });
  expect(r.html).not.toContain("<a");
});

test("cyrillic quotes and × survive", () => {
  const html = "<p>„Крста × Магда“ живели су код Дојан бунар.</p>";
  const r = autolink(html, { registry });
  expect(r.html.replace(/<a [^>]+>|<\/a>/g, "")).toBe(html);
  expect(r.html).toContain('<a href="/atar/dojan-bunar">Дојан бунар</a>');
});

test("photo embeds are not treated as wikilinks", () => {
  const r = translateWikilinks("Текст\n\n![[jevtic/4-31.webp]]\n\nдаље", registry);
  expect(r.unresolved).toEqual([]);
  expect(r.md).toContain("![[jevtic/4-31.webp]]");
});
