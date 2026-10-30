import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";
import { config } from "@/middleware";

test("the site has a favicon, a real .ico, served outside the password gate", () => {
  const ico = readFileSync(join(__dirname, "../app/favicon.ico"));
  // ICONDIR: reserved 0, type 1 (icon), at least one image
  expect([ico.readUInt16LE(0), ico.readUInt16LE(2)]).toEqual([0, 1]);
  expect(ico.readUInt16LE(4)).toBeGreaterThan(0);
  expect(config.matcher[0]).toContain("favicon.ico");
});
