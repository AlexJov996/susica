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
    "/o-selu": "/",
    "/monografija": "/",
    "/monografija/:path*": "/",
    "/stara": "/",
  });
  expect(rules.every((r) => r.permanent === true)).toBe(true);
});

test("preview builds leave the shared database alone", () => {
  const script = JSON.parse(readFileSync("package.json", "utf-8")).scripts["vercel-build"] as string;
  expect(script).toContain("VERCEL_ENV");
  expect(script).not.toContain("accept-data-loss");
});
