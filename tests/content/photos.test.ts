import { join } from "node:path";
import { expect, test } from "vitest";
import { extractDocxImages } from "@/lib/content/docx";
import { loadPhotos } from "@/lib/content/photos";

test("loadPhotos parses table", async () => {
  const photos = await loadPhotos(join(__dirname, "../fixtures/wiki-photos/photos.md"));
  expect(photos.get("jevtic/1-07.webp")).toEqual({ file: "jevtic/1-07.webp", caption: "Поглед на Сушицу са Велетина", source: "Јевтић 2020, део 1", author: "Небојша Јевтић", skip: false });
  expect(photos.get("jevtic/5-34.webp")?.skip).toBe(true);
});

const rels = `<Relationships><Relationship Id="rId7" Target="media/image7.jpeg"/><Relationship Id="rId8" Target="media/image8.jpeg"/><Relationship Id="rId9" Target="media/image9.emf"/><Relationship Id="rId10" Target="media/image10.jpeg"/></Relationships>`;
const p = (inner: string) => `<w:p>${inner}</w:p>`;
const t = (s: string) => `<w:r><w:t>${s}</w:t></w:r>`;
const img = (id: string) => `<w:drawing><a:blip r:embed="${id}"/></w:drawing>`;
const body = "Ово је дугачак пасус текста из књиге који сигурно није натпис испод слике јер има много речи и завршава се тачком на крају реченице.";

test("caption is the next short paragraph after an image", () => {
  const xml = `<w:body>${p(img("rId7"))}${p(t("Поглед на Сушицу са Велетина"))}${p(t(body))}</w:body>`;
  expect(extractDocxImages(xml, rels)).toEqual([{ media: "image7.jpeg", caption: "Поглед на Сушицу са Велетина" }]);
});

test("caption inside the image's text box wins", () => {
  const xml = `<w:body>${p(img("rId8") + `<w:txbxContent>${p(t("Шашковац и Велетин изблиза"))}</w:txbxContent>`)}${p(t("Други кратак ред"))}</w:body>`;
  expect(extractDocxImages(xml, rels)[0].caption).toBe("Шашковац и Велетин изблиза");
});

test("body text after an image is not a caption", () => {
  const xml = `<w:body>${p(img("rId10"))}${p(t(body))}</w:body>`;
  expect(extractDocxImages(xml, rels)).toEqual([{ media: "image10.jpeg", caption: "" }]);
});

test("emf images are skipped", () => {
  const xml = `<w:body>${p(img("rId9"))}${p(t("Натпис"))}</w:body>`;
  expect(extractDocxImages(xml, rels)).toEqual([]);
});

import { mergeRegister } from "@/lib/content/photos";

test("re-extraction keeps hand-added rows it did not produce", () => {
  const previous = new Map([
    ["krstic/korica.webp", { file: "krstic/korica.webp", caption: "Корица", source: "Крстић 1998", author: "", skip: false }],
    ["jevtic/1-07.webp", { file: "jevtic/1-07.webp", caption: "Ручно исправљен натпис", source: "Јевтић 2020, део 1", author: "", skip: false }],
  ]);
  const produced = [{ file: "jevtic/1-07.webp", caption: "аутоматски", source: "Јевтић 2020, део 1", author: "", skip: false }];
  const rows = mergeRegister(previous, produced);
  expect(rows.map((r) => r.file)).toEqual(["jevtic/1-07.webp", "krstic/korica.webp"]);
  expect(rows[0].caption).toBe("Ручно исправљен натпис");
});
