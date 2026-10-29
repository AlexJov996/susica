import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test } from "vitest";
import { loadAtarIntro, loadCollection, loadCrkvaIntro } from "@/lib/content/load";
import type { Cin, Mesto } from "@/lib/content/types";

const place = (slug: string, title: string, extra = "") => `---
type: mesto
title: ${title}
slug: ${slug}
summary: Кратко.
kind: brdo
coords: [40, 60]
approx: true
sources: ["Јевтић 2020, део 1"]
${extra}
---
Текст.
`;
const act = (slug: string, order: number) => `---
type: cin
title: Чин ${order}
slug: ${slug}
summary: Кратко.
order: ${order}
years: "1991"
sources: ["Јевтић 2020, део 3"]
---
Текст.
`;

function wiki(files: Record<string, string>): string {
  const root = mkdtempSync(join(tmpdir(), "p4-"));
  for (const [path, body] of Object.entries(files)) {
    mkdirSync(join(root, path, ".."), { recursive: true });
    writeFileSync(join(root, path), body);
  }
  return root;
}

test("a valid place loads with its kind, position and approx flag", async () => {
  const [p] = await loadCollection<Mesto>("atar", wiki({ "atar/veletin.md": place("veletin", "Велетин") }));
  expect(p).toMatchObject({ type: "mesto", kind: "brdo", coords: [40, 60], approx: true });
});

test("a place with an unknown kind, a position off the sketch or no approx flag is refused, naming the file", async () => {
  await expect(loadCollection("atar", wiki({ "atar/a.md": place("a", "А").replace("kind: brdo", "kind: reka") }))).rejects.toThrow(/a\.md.*kind/);
  await expect(loadCollection("atar", wiki({ "atar/b.md": place("b", "Б").replace("[40, 60]", "[120, 4]") }))).rejects.toThrow(/b\.md.*coords/);
  await expect(loadCollection("atar", wiki({ "atar/c.md": place("c", "В").replace("approx: true\n", "") }))).rejects.toThrow(/c\.md.*approx/);
});

test("two acts with the same order are refused", async () => {
  await expect(loadCollection<Cin>("crkva", wiki({ "crkva/1-a.md": act("1-a", 1), "crkva/1-b.md": act("1-b", 1) }))).rejects.toThrow(/order 1/);
  const ok = await loadCollection<Cin>("crkva", wiki({ "crkva/2-b.md": act("2-b", 2), "crkva/1-a.md": act("1-a", 1) }));
  expect(ok.map((c) => c.slug)).toEqual(["1-a", "2-b"]);
});

test("an act outside 1–6 is refused", async () => {
  await expect(loadCollection<Cin>("crkva", wiki({ "crkva/7.md": act("7", 7) }))).rejects.toThrow(/order/);
});

const intro = `---
summary: Атар.
sources: ["Јевтић 2020, део 1"]
route: [rid, veletin]
names:
  - { name: Ступ, text: „њиве са именима Ступ“, source: "Јевтић 2020, део 1" }
---
Сушички атар.
`;

test("the land's intro file gives the procession route and the other names", async () => {
  const root = wiki({ "atar/_atar.md": intro, "atar/rid.md": place("rid", "Рид"), "atar/veletin.md": place("veletin", "Велетин") });
  const a = await loadAtarIntro(root);
  expect(a.route).toEqual(["rid", "veletin"]);
  expect(a.names[0]).toMatchObject({ name: "Ступ", source: "Јевтић 2020, део 1" });
  expect(a.bodyHtml).toContain("<p>");
  expect((await loadCollection("atar", root)).map((p) => p.slug)).toEqual(["rid", "veletin"]);
});

test("a route stop that is not a place is refused", async () => {
  await expect(loadAtarIntro(wiki({ "atar/_atar.md": intro, "atar/rid.md": place("rid", "Рид") }))).rejects.toThrow(/veletin/);
});

test("the church's intro file gives its people and tokens", async () => {
  const root = wiki({
    "crkva/_crkva.md": `---
summary: Црква.
sources: ["Јевтић 2020, део 3"]
people:
  - { name: Радица, role: поп, cin: 1 }
  - { name: Срђан, role: приложник, ref: jovanovic-i-stolic/srdjan-1962, cin: 5 }
tokens:
  - { title: Стари дуб, photo: jevtic/3-02.webp, cin: 3, text: Најстарији дуб. }
---
Црква Светог Димитрија.
`,
  });
  const c = await loadCrkvaIntro(root);
  expect(c.people).toHaveLength(2);
  expect(c.people[1].ref).toBe("jovanovic-i-stolic/srdjan-1962");
  expect(c.tokens[0]).toMatchObject({ title: "Стари дуб", cin: 3 });
});
