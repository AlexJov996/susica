import { expect, test } from "vitest";
import { renderToString } from "react-dom/server";
import { Lineage } from "@/components/tree/Lineage";
import { paragraphsHtml } from "@/lib/tree/build";
import type { TreeNode } from "@/lib/tree/types";

const n = (id: string, children: TreeNode[] = []): TreeNode => ({ id, name: id.toUpperCase(), href: `/loze/h/${id}`, children });

test("one link per person, children nested under their parent", () => {
  const html = renderToString(<Lineage data={n("a", [n("b", [n("c")]), n("d")])} />);
  expect(html.match(/<a /g)).toHaveLength(4);
  expect(html).toMatch(/href="\/loze\/h\/b"[^]*?<ol[^]*?href="\/loze\/h\/c"[^]*?<\/ol>[^]*?href="\/loze\/h\/d"/);
});

test("the house root of a several-founder house is not a link", () => {
  const html = renderToString(<Lineage data={{ id: "house:h", name: "Кућа", house: true, children: [n("a"), n("b")] }} />);
  expect(html.match(/<a /g)).toHaveLength(2);
  expect(html).not.toContain("Кућа");
});

test("house description becomes escaped paragraphs", () => {
  expect(paragraphsHtml(["а <б>", "в & г"])).toBe("<p>а &lt;б&gt;</p>\n<p>в &amp; г</p>");
});
