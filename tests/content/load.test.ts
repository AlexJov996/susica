import { join } from "node:path";
import { expect, test } from "vitest";
import { loadCollection, loadPage } from "@/lib/content/load";
import type { Tacka } from "@/lib/content/types";

const FIX = join(__dirname, "../fixtures/wiki");
const BAD = join(__dirname, "../fixtures/wiki-bad");

test("loads tacke sorted by order and renders body", async () => {
  const tacke = await loadCollection<Tacka>("letopis", FIX);
  expect(tacke).toHaveLength(2);
  expect(tacke[0].slug).toBe("1455-defter");
  expect(tacke[0].order).toBe(3);
  expect(tacke[0].yearLabel).toBe("1455");
  expect(tacke[0].bodyHtml).toContain("<p>");
  expect(tacke[0].file).toMatch(/1455-defter\.md$/);
});

test("missing page returns null", async () => {
  expect(await loadPage("letopis", "nema", FIX)).toBeNull();
});

test("frontmatter without sources throws", async () => {
  await expect(loadCollection("letopis", BAD)).rejects.toThrow(/sources/);
});

test("missing collection directory yields an empty list", async () => {
  expect(await loadCollection("atar", FIX)).toEqual([]);
});
