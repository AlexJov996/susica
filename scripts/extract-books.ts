// Pulls the text, photos and captions out of Jevtić's book (knjige/SUSICA 1–5.docx).
//   text   → pdf-extract/jevtic/susica-<n>.txt   (working data, gitignored)
//   photos → public/photos/jevtic/<n>-<NN>.webp  (NN = Word's own image number, so paths never shift)
//   wiki/photos.md register, keeping captions that were corrected by hand on earlier runs.
import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { extractDocxImages } from "../lib/content/docx";
import { loadPhotos, mergeRegister, type PhotoMeta } from "../lib/content/photos";

const ROOT = process.cwd();
const BOOKS = join(ROOT, "knjige");
const TEXT_OUT = join(ROOT, "pdf-extract", "jevtic");
const PHOTO_OUT = join(ROOT, "public", "photos", "jevtic");
const REGISTER = join(ROOT, "wiki", "photos.md");

const unzip = (docx: string, entry: string) => execFileSync("unzip", ["-p", docx, entry], { maxBuffer: 256 * 1024 * 1024 });

(async () => {
  mkdirSync(TEXT_OUT, { recursive: true });
  mkdirSync(PHOTO_OUT, { recursive: true });
  const previous = await loadPhotos(REGISTER);
  const rows: PhotoMeta[] = [];

  const docs = readdirSync(BOOKS)
    .filter((f) => /^SUSICA \d.*\.docx$/.test(f))
    .sort();
  for (const doc of docs) {
    const part = doc.match(/^SUSICA (\d)/)![1];
    const path = join(BOOKS, doc);
    execFileSync("textutil", ["-convert", "txt", "-output", join(TEXT_OUT, `susica-${part}.txt`), path]);

    const images = extractDocxImages(unzip(path, "word/document.xml").toString("utf-8"), unzip(path, "word/_rels/document.xml.rels").toString("utf-8"));
    let written = 0;
    for (const { media, caption } of images) {
      const nn = media.match(/(\d+)/)![1].padStart(2, "0");
      const file = `jevtic/${part}-${nn}.webp`;
      if (rows.some((r) => r.file === file)) continue; // the same picture used twice in the book
      await sharp(unzip(path, `word/media/${media}`)).rotate().resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true }).webp({ quality: 78 }).toFile(join(ROOT, "public", "photos", file));
      written++;
      rows.push({
        file,
        caption,
        source: part === "5" ? "Јевтић 2020, фото-прилог" : `Јевтић 2020, део ${part}`,
        author: "",
        skip: /Скопља/.test(caption),
      });
    }
    console.log(`${doc}: ${images.length} pictures, ${written} written, ${images.filter((i) => i.caption).length} with a caption`);
  }

  const register = mergeRegister(previous, rows);
  const cell = (s: string) => s.replace(/\|/g, "/");
  writeFileSync(
    REGISTER,
    [
      "---",
      "type: meta",
      "title: Регистар фотографија",
      "---",
      "",
      "Једна фотографија по реду. Натписи су извучени из књиге и могу се исправљати руком; поновно покретање `pnpm extract:books` их чува.",
      "",
      "| file | caption | source | author | skip |",
      "|---|---|---|---|---|",
      ...register.map((r) => `| ${r.file} | ${cell(r.caption)} | ${cell(r.source)} | ${cell(r.author)} | ${r.skip ? "да" : ""} |`),
      "",
    ].join("\n"),
  );
  console.log(`register: ${register.length} photos, ${register.filter((r) => r.caption).length} with a caption`);
})();
