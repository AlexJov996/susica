import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, expect, test } from "vitest";
import { loadCollection } from "@/lib/content/load";
import { setOverlayProvider } from "@/lib/content/wikiFs";
import { checkAll } from "@/lib/links/checkAll";
import { assembleSite } from "@/lib/links/site";

function wiki(files: Record<string, string>): string {
  const root = mkdtempSync(join(tmpdir(), "wikifs-"));
  for (const [path, body] of Object.entries(files)) {
    mkdirSync(join(root, path, ".."), { recursive: true });
    writeFileSync(join(root, path), body);
  }
  return root;
}

const tema = (slug: string, title: string, body = "[[zivot:a|а]]", order = 1) =>
  `---\ntype: tema\ntitle: ${title}\nslug: ${slug}\nsummary: Кратко.\norder: ${order}\nsources: ["Јевтић 2020"]\n---\n${body}\n`;

afterEach(() => setOverlayProvider(async () => new Map()));

test("with no overlay the loaders read the disk", async () => {
  const root = wiki({ "zivot/a.md": tema("a", "Кућа") });
  expect((await loadCollection("zivot", root)).map((p) => p.title)).toEqual(["Кућа"]);
});

test("an overlaid file replaces the disk text", async () => {
  const root = wiki({ "zivot/a.md": tema("a", "Кућа") });
  setOverlayProvider(async () => new Map([[join(root, "zivot/a.md"), tema("a", "Нова кућа")]]));
  expect((await loadCollection("zivot", root)).map((p) => p.title)).toEqual(["Нова кућа"]);
});

test("a new file in the overlay joins its collection", async () => {
  const root = wiki({ "zivot/a.md": tema("a", "Кућа") });
  setOverlayProvider(async () => new Map([[join(root, "zivot/b.md"), tema("b", "Школа", "[[zivot:a|а]]", 2)]]));
  expect((await loadCollection("zivot", root)).map((p) => p.slug)).toEqual(["a", "b"]);
});

test("a file the overlay deletes leaves its collection", async () => {
  const root = wiki({ "zivot/a.md": tema("a", "Кућа"), "zivot/b.md": tema("b", "Школа", "[[zivot:a|а]]", 2) });
  setOverlayProvider(async () => new Map([[join(root, "zivot/b.md"), null]]));
  expect((await loadCollection("zivot", root)).map((p) => p.slug)).toEqual(["a"]);
});

test("checkAll reports a dead wikilink in an overlaid page", async () => {
  const root = wiki({ "zivot/a.md": tema("a", "Кућа") });
  setOverlayProvider(async () => new Map([[join(root, "zivot/a.md"), tema("a", "Кућа", "Види [[letopis:nema]].")]]));
  const site = assembleSite({ families: [], people: [] }, await loadCollection("zivot", root), { linkPeople: false });
  const { errors } = await checkAll(site, root);
  expect(errors.some((e) => e.includes("letopis:nema"))).toBe(true);
});
