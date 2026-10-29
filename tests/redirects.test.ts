import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import config from "@/next.config";

test("old routes go permanently to the new ones", async () => {
  const rules = await config.redirects!();
  const map = Object.fromEntries(rules.map((r) => [r.source, r.destination]));
  expect(map).toEqual({
    "/porodice": "/loze",
    "/porodice/:slug": "/loze/:slug",
    "/istorija": "/letopis",
    "/istorija/:path*": "/letopis",
    "/o-selu": "/atar",
    "/monografija": "/o-knjigama",
    "/monografija/:path*": "/o-knjigama",
    "/stara": "/",
    "/loze/andrejevic/:path*": "/loze",
    "/loze/denic-milana/:path*": "/loze/denic-denic",
    "/loze/porodice-roma/:path*": "/loze",
  });
  expect(rules.every((r) => r.permanent === true)).toBe(true);
});

test("houses that are not a tree of the book lead to where their people are now", async () => {
  const { NOT_A_TREE } = await import("@/scripts/trees-table");
  const { slugify } = await import("@/lib/parser/slugify");
  const sources = (await config.redirects!()).map((r) => r.source);
  for (const file of NOT_A_TREE) expect(sources).toContain(`/loze/${slugify(file)}/:path*`);
});

test("preview builds leave the shared database alone", () => {
  const script = JSON.parse(readFileSync("package.json", "utf-8")).scripts["vercel-build"] as string;
  expect(script).toContain("VERCEL_ENV");
  expect(script).not.toContain("accept-data-loss");
});
