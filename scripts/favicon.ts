// One-off: draws the site's favicon (a gold „С“ on the Film ground) and writes app/favicon.ico (PNG images inside an ICO).
// Run with `pnpm exec tsx scripts/favicon.ts`; the result is committed.
import { writeFileSync } from "node:fs";
import sharp from "sharp";

const svg = (size: number) =>
  Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="12" fill="#0c0a08"/>
  <text x="32" y="47" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="46" font-weight="600" fill="#c9a45a">С</text>
</svg>`);

async function main() {
const sizes = [16, 32, 48];
const pngs = await Promise.all(sizes.map((s) => sharp(svg(s)).png().toBuffer()));

// ICONDIR (6 bytes) + one ICONDIRENTRY (16 bytes) per image, then the PNG data
const head = Buffer.alloc(6 + 16 * sizes.length);
head.writeUInt16LE(0, 0);
head.writeUInt16LE(1, 2);
head.writeUInt16LE(sizes.length, 4);
let offset = head.length;
sizes.forEach((s, i) => {
  const e = 6 + 16 * i;
  head.writeUInt8(s % 256, e);
  head.writeUInt8(s % 256, e + 1);
  head.writeUInt8(0, e + 2);
  head.writeUInt8(0, e + 3);
  head.writeUInt16LE(1, e + 4);
  head.writeUInt16LE(32, e + 6);
  head.writeUInt32LE(pngs[i].length, e + 8);
  head.writeUInt32LE(offset, e + 12);
  offset += pngs[i].length;
});
writeFileSync("app/favicon.ico", Buffer.concat([head, ...pngs]));
console.log("app/favicon.ico", offset, "bytes");
}
main();
