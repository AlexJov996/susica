import { readFileSync } from "node:fs";
import { expect, test } from "vitest";

const css = readFileSync("app/globals.css", "utf-8");
const rule = (selector: string) => css.match(new RegExp(`${selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*\\{([^}]*)\\}`))?.[1] ?? "";

test("the tree box leaves pinch to the tree and vertical swipes to the page", () => {
  expect(rule(".tree-box")).toContain("touch-action: pan-y");
});

test("every person has a hit area of at least 24px, however small the dot", () => {
  expect(rule(".tree-box .person::before")).toContain("max(100%, 24px)");
});

test("on a phone only the founder's name is always shown", () => {
  const phone = css.slice(css.indexOf("@media (max-width: 47.99em) {\n    .tree-box"));
  expect(phone).toMatch(/\.tree-box \.person\.g1 \.nm, \.tree-box \.person\.g2 \.nm \{ opacity: 0; \}/);
});
