import { readFileSync } from "node:fs";
import { renderToString } from "react-dom/server";
import { parse } from "yaml";
import { expect, test } from "vitest";
import { DataForm } from "@/components/admin/DataForm";
import { addRecord, moveItem, removeItem } from "@/lib/admin/records";
import { readValues, specsFor } from "@/lib/admin/schema";

const load = (path: string) => {
  const data = (parse(/^---\n([\s\S]*?)\n---/.exec(readFileSync(path, "utf-8"))![1]) ?? {}) as Record<string, unknown>;
  const specs = specsFor(path, data);
  return { specs, values: readValues(specs, data) };
};

test("the form shows each value of a letopis point and a memorial group", () => {
  const p = load("wiki/letopis/1455-defter.md");
  const html = renderToString(<DataForm specs={p.specs} values={p.values} onChange={() => {}} />);
  expect(html).toContain('value="1455"');
  expect(html).toContain("Места у атару");
  const s = load("wiki/spomen/1999.md");
  const names = renderToString(<DataForm specs={s.specs} values={s.values} onChange={() => {}} />);
  expect(names).toContain('value="Јовановић Драган"');
  expect(names).toContain("Додај");
});

test("adding a memorial name gives the list one more, empty record", () => {
  const s = load("wiki/spomen/1999.md");
  const spec = s.specs.find((x) => x.key === "names")!;
  const next = addRecord(s.values.names as object[], spec);
  expect(next).toHaveLength((s.values.names as object[]).length + 1);
  expect(next.at(-1)).toEqual({ name: "", ref: "", note: "" });
});

test("moving a record up swaps it with the one above; removing drops only it", () => {
  expect(moveItem(["а", "б", "в"], 2, -1)).toEqual(["а", "в", "б"]);
  expect(moveItem(["а", "б"], 0, -1)).toEqual(["а", "б"]);
  expect(removeItem(["а", "б", "в"], 1)).toEqual(["а", "в"]);
});
