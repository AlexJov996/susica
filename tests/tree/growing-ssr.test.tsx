import { expect, test } from "vitest";
import { renderToString } from "react-dom/server";
import { GrowingTree } from "@/components/tree/GrowingTree";
import type { TreeNode } from "@/lib/tree/types";

const n = (id: string, children: TreeNode[] = [], house = false): TreeNode => ({ id, name: id, href: `/loze/h/${id}`, children, ...(house ? { house } : {}) });

test("before the tree grows, the server page already names the real number of generations", () => {
  const html = renderToString(<GrowingTree data={n("a", [n("b", [n("c")])])} title="Т" houseName="Х" />);
  expect(html).toMatch(/Колено <!-- -->1<!-- --> од <!-- -->3/);
});

test("a house with several founders counts the founders as generation 1", () => {
  const html = renderToString(<GrowingTree data={n("h", [n("a", [n("b")]), n("c")], true)} title="Т" houseName="Х" />);
  expect(html).toMatch(/Колено <!-- -->1<!-- --> од <!-- -->2/);
});

test("a keyboard visitor can skip past the tree's buttons", () => {
  const html = renderToString(<GrowingTree data={n("a", [n("b")])} title="Т" houseName="Х" />);
  const href = html.match(/<a[^>]*href="#([^"]+)"[^>]*>Прескочи стабло<\/a>/)?.[1];
  expect(href).toBeTruthy();
  expect(html.indexOf(`id="${href}"`)).toBeGreaterThan(html.indexOf("tree-box"));
});
