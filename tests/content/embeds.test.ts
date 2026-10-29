import { expect, test } from "vitest";
import { embedPhotos, photoEmbeds } from "@/lib/content/embeds";

const photo = { file: "jevtic/4-31.webp", src: "/photos/jevtic/4-31.webp", width: 1600, height: 1200, caption: "Грачаничка повеља „на зиду“", source: "Јевтић 2020, део 4", author: "", skip: false };

test("finds embeds in markdown", () => {
  expect(photoEmbeds("а\n\n![[jevtic/4-31.webp]]\n\nб ![[jevtic/1-01.webp]]")).toEqual(["jevtic/4-31.webp", "jevtic/1-01.webp"]);
});

test("replaces an embed paragraph with a figure carrying caption and source", () => {
  const html = embedPhotos("<p>а</p>\n<p>![[jevtic/4-31.webp]]</p>", new Map([[photo.file, photo]]));
  expect(html).toContain('<figure class="embed">');
  expect(html).toContain('src="/photos/jevtic/4-31.webp"');
  expect(html).toContain('width="1600" height="1200"');
  expect(html).toContain("Грачаничка повеља „на зиду“");
  expect(html).toContain("Јевтић 2020, део 4");
  expect(html).not.toContain("![[");
});

test("an embed whose photo is unknown is removed, not shown raw", () => {
  expect(embedPhotos("<p>![[jevtic/9-99.webp]]</p>", new Map())).toBe("");
});
