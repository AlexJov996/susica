import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { checkFamily } from "@/lib/parser/checkFamily";
import { NEW_FILES, TREES } from "@/scripts/trees-table";

test("every house file passes the count gate", () => {
  const bad = TREES.map((t) => [t, checkFamily(`${t.file}.md`, readFileSync(`wiki/families/${t.file}.md`, "utf-8"), t)] as const)
    .filter(([, r]) => r.status !== "ok")
    .map(([t, r]) => `${t.slug}: ${r.status} ${r.errors.join("; ")}`);
  expect(bad).toEqual([]);
  expect(NEW_FILES.size).toBe(0);
});

test("there is no seed: the site reads the trees from the wiki (phase 6d)", () => {
  expect(JSON.parse(readFileSync("package.json", "utf-8")).scripts["db:seed"]).toBeUndefined();
});
