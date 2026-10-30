import sharp from "sharp";
import { expect, test, vi } from "vitest";
import { imageName, processUpload } from "@/lib/admin/images";

const meta = { caption: "Кућа Крстића", source: "Јевтић 2020", author: "" };
const jpeg = (w: number, h: number) => sharp({ create: { width: w, height: h, channels: 3, background: { r: 120, g: 90, b: 60 } } }).jpeg();

test("a large photo comes back as WebP no wider than 2400 px", async () => {
  const r = await processUpload(await jpeg(4000, 3000).toBuffer(), "IMG_0001.jpg", meta);
  if ("error" in r) throw new Error(r.error);
  expect([r.width, r.height]).toEqual([2400, 1800]);
  expect((await sharp(r.data).metadata()).format).toBe("webp");
});

test("a small photo is not enlarged", async () => {
  const r = await processUpload(await jpeg(800, 600).toBuffer(), "x.jpg", meta);
  if ("error" in r) throw new Error(r.error);
  expect([r.width, r.height]).toEqual([800, 600]);
});

test("location and camera data do not survive", async () => {
  const withGps = await jpeg(600, 400).withExif({ IFD0: { Make: "Phone", Model: "X" }, IFD3: { GPSLatitudeRef: "N", GPSLatitude: "42/1 35/1 0/1", GPSLongitudeRef: "E", GPSLongitude: "21/1 11/1 0/1" } }).toBuffer();
  expect((await sharp(withGps).metadata()).exif).toBeDefined();
  const r = await processUpload(withGps, "gps.jpg", meta);
  if ("error" in r) throw new Error(r.error);
  const m = await sharp(r.data).metadata();
  expect(m.exif).toBeUndefined();
  expect(m.xmp).toBeUndefined();
  expect(m.icc).toBeUndefined();
});

test("a sideways phone photo is turned upright", async () => {
  const sideways = await jpeg(400, 200).withMetadata({ orientation: 6 }).toBuffer();
  const r = await processUpload(sideways, "s.jpg", meta);
  if ("error" in r) throw new Error(r.error);
  expect([r.width, r.height]).toEqual([200, 400]);
});

test("something that is not a picture is refused in Serbian", async () => {
  const r = await processUpload(Buffer.from("ово није слика"), "dokument.pdf", meta);
  expect(r).toEqual({ error: expect.stringContaining("не може да се прочита") });
});

test("a picture over 4 MB is refused", async () => {
  const r = await processUpload(Buffer.alloc(4 * 1024 * 1024 + 1), "big.jpg", meta);
  expect(r).toEqual({ error: expect.stringContaining("превелика") });
});

test("the name comes from the caption and the picture's own hash", async () => {
  const bytes = Buffer.from("исте бајтове");
  expect(imageName(bytes, "Кућа Крстића", "IMG_0001.jpg")).toMatch(/^admin\/kuca-krstica-[0-9a-f]{6}\.webp$/);
  expect(imageName(bytes, "Кућа Крстића", "IMG_0001.jpg")).toBe(imageName(bytes, "Кућа Крстића", "IMG_0001.jpg"));
  expect(imageName(bytes, "", "Crkva Sv Dimitrija.JPG")).toMatch(/^admin\/crkva-sv-dimitrija-[0-9a-f]{6}\.webp$/);
  expect(imageName(bytes, "Врло дугачак натпис који се протеже далеко преко четрдесет слова у слугу", "x.jpg").split("/")[1].length).toBeLessThanOrEqual(40 + 1 + 6 + 5);
});

test("a picture of someone else's draft is not served", async () => {
  vi.resetModules();
  vi.doMock("@/lib/admin/auth", () => ({ currentActor: async () => ({ id: "n", role: "EDITOR" }) }));
  vi.doMock("@/lib/admin/store", () => ({
    getDraftImage: async () => ({ id: "i1", data: Buffer.from([1, 2]), draft: { authorId: "d", status: "DRAFT" } }),
  }));
  const { GET } = await import("@/app/api/admin/slika/[id]/route");
  const res = await GET(new Request("https://susica.rs/api/admin/slika/i1") as never, { params: Promise.resolve({ id: "i1" }) });
  expect(res.status).toBe(404);
  vi.doMock("@/lib/admin/auth", () => ({ currentActor: async () => ({ id: "d", role: "EDITOR" }) }));
  vi.resetModules();
  const own = await (await import("@/app/api/admin/slika/[id]/route")).GET(new Request("https://susica.rs/api/admin/slika/i1") as never, { params: Promise.resolve({ id: "i1" }) });
  expect(own.status).toBe(200);
  expect(own.headers.get("cache-control")).toContain("private");
  expect(own.headers.get("content-type")).toBe("image/webp");
  vi.doUnmock("@/lib/admin/auth");
  vi.doUnmock("@/lib/admin/store");
  vi.resetModules();
});
