import { renderToString } from "react-dom/server";
import { expect, test } from "vitest";
import { BarChart } from "@/components/brojevi/BarChart";
import { DataTable } from "@/components/brojevi/DataTable";
import { LineChart } from "@/components/brojevi/LineChart";
import { Pyramid } from "@/components/brojevi/Pyramid";
import { TableBlock } from "@/components/brojevi/TableBlock";
import type { Tabela } from "@/lib/content/types";

const table = (rows: Tabela["rows"], extra: Partial<Tabela> = {}): Tabela =>
  ({
    type: "tabela", collection: "brojevi", slug: "popisi", title: "Пописи становништва", summary: "Кратко.", order: 1, sources: ["Крстић 1998"], bodyMd: "", bodyHtml: "", file: "p.md",
    columns: [{ key: "godina", label: "Година", num: true }, { key: "zitelji", label: "Житељи", num: true }],
    rows,
    chart: { kind: "line", x: "godina", y: ["zitelji"] },
    ...extra,
  }) as Tabela;

test("a line chart draws only the values the table has, and names its extremes", () => {
  const html = renderToString(LineChart({ table: table([{ godina: 1455, zitelji: null }, { godina: 1945, zitelji: 555 }, { godina: 1948, zitelji: 575 }, { godina: 1961, zitelji: 757 }]) }));
  expect(html.match(/<circle/g)).toHaveLength(3);
  for (const v of ["555", "575", "757"]) expect(html).toContain(`>${v}<`);
  expect(html).not.toContain(">1455<");
  expect(html).toMatch(/role="img"/);
  expect(html).toMatch(/aria-label="[^"]*757[^"]*"/);
});

test("a gap in the middle of a series breaks the line instead of drawing through zero", () => {
  const html = renderToString(LineChart({ table: table([{ godina: 1948, zitelji: 575 }, { godina: 1953, zitelji: null }, { godina: 1961, zitelji: 757 }, { godina: 1971, zitelji: 718 }]) }));
  const d = /<path[^>]* d="([^"]+)"/.exec(html)![1];
  expect(d.match(/M/g)).toHaveLength(2);
});

const iseljeni = table(
  [{ mesto: "Грачаница", porodice: 36 }, { mesto: "Приштина", porodice: 19 }, { mesto: "Београд", porodice: 9 }],
  { columns: [{ key: "mesto", label: "Место" }, { key: "porodice", label: "Породице", num: true }], chart: { kind: "bar", x: "mesto", y: ["porodice"] } },
);

test("a bar chart keeps the table's order and prints each value", () => {
  const html = renderToString(BarChart({ table: iseljeni }));
  const names = [...html.matchAll(/>(Грачаница|Приштина|Београд)</g)].map((m) => m[1]);
  expect(names).toEqual(["Грачаница", "Приштина", "Београд"]);
  for (const v of ["36", "19", "9"]) expect(html).toContain(`>${v}<`);
});

test("two series get a legend; one series does not", () => {
  const two = table([{ godina: 1971, srbi: 509, albanci: 208 }], {
    columns: [{ key: "godina", label: "Попис" }, { key: "srbi", label: "Срби", num: true }, { key: "albanci", label: "Албанци", num: true }],
    chart: { kind: "bar", x: "godina", y: ["srbi", "albanci"] },
  });
  expect(renderToString(BarChart({ table: two }))).toMatch(/class="chart-legend"[^]*Срби[^]*Албанци/);
  expect(renderToString(BarChart({ table: iseljeni }))).not.toContain("chart-legend");
});

test("a pyramid puts the first series left and the second right on one scale", () => {
  const p = table([{ starost: "0-4", m: 45, z: 33 }, { starost: "5-9", m: 41, z: 29 }], {
    columns: [{ key: "starost", label: "Старост" }, { key: "m", label: "Мушко", num: true }, { key: "z", label: "Женско", num: true }],
    chart: { kind: "pyramid", x: "starost", y: ["m", "z"] },
  });
  const html = renderToString(Pyramid({ table: p }));
  expect(html).toContain(">0-4<");
  expect(html).toMatch(/Мушко[^]*Женско/);
  expect(html.match(/class="bar-left"/g)).toHaveLength(2);
  expect(html.match(/class="bar-right"/g)).toHaveLength(2);
});

test("the table shows a dash for a missing value, the book's sum in the footer, and labels every cell for phones", () => {
  const t = table([{ godina: 1455, zitelji: null }, { godina: 1948, zitelji: 575 }], { total: { godina: "Укупно", zitelji: 999 } });
  const html = renderToString(DataTable({ table: t }));
  expect(html).toContain("<caption");
  expect(html).toMatch(/<td[^>]*>—<\/td>/);
  expect(html).toMatch(/<tfoot>[^]*999/);
  expect(html.match(/<td /g)!.length).toBe(html.match(/data-label=/g)!.length);
});

test("a table block is an anchored section that lands below the navigation", () => {
  const html = renderToString(TableBlock({ table: table([{ godina: 1948, zitelji: 575 }]), html: "<p>Текст.</p>" }));
  expect(html).toMatch(/<section[^>]*id="popisi"[^>]*class="[^"]*scroll-mt-32/);
  expect(html).toContain("<p>Текст.</p>");
});

test("labels of points that sit too close are left to the table, and the last point is always labelled", () => {
  const html = renderToString(LineChart({ table: table([{ godina: 1945, zitelji: 555 }, { godina: 1948, zitelji: 575 }, { godina: 1961, zitelji: 757 }, { godina: 1991, zitelji: 614 }]) }));
  expect(html.match(/<circle/g)).toHaveLength(4);
  expect(html).not.toContain(">575<");
  for (const v of ["555", "757", "614"]) expect(html).toContain(`>${v}<`);
  expect(html).toContain("<title>1948: 575</title>");
});

test("long category names go above their bars instead of past the left edge", () => {
  const long = table([{ rod: "Алимчевићи, Арнаути из фиса Крснићи", kuce: 5 }, { rod: "Рајковчани", kuce: 12 }], {
    columns: [{ key: "rod", label: "Род" }, { key: "kuce", label: "Куће", num: true }],
    chart: { kind: "bar", x: "rod", y: ["kuce"] },
  });
  const html = renderToString(BarChart({ table: long }));
  const label = /<text([^>]*)>Алимчевићи, Арнаути из фиса Крснићи<\/text>/.exec(html)![1];
  expect(label).toMatch(/x="0"/);
  expect(label).not.toContain('text-anchor="end"');
  expect(html).toMatch(/<path d="M0,/);
});
