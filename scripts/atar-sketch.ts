// One-off: the map frame of „Скица разграничења села Сушице (КО Сушица)“ (Јевтић 2020, део 1, jevtic/1-07.webp)
// without the book's caption above it, as the base of the /atar map. Points on the map are in percent of this crop.
//   pnpm exec tsx scripts/atar-sketch.ts
import sharp from "sharp";

const CROP = { left: 32, top: 54, width: 874, height: 648 }; // inside the drawn frame of the 960 × 755 photo

sharp("public/photos/jevtic/1-07.webp")
  .extract(CROP)
  .webp({ quality: 88 })
  .toFile("public/photos/atar/skica.webp")
  .then((i) => console.log(`public/photos/atar/skica.webp ${i.width}×${i.height}`));
