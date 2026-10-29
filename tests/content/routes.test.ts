import { expect, test } from "vitest";
import { linkableCollections } from "@/lib/content/routes";

test("only collections whose route is enabled are linkable", () => {
  expect(linkableCollections(["/", "/letopis"])).toEqual(["letopis"]);
});

test("enabling a route makes its collection linkable", () => {
  expect(linkableCollections(["/", "/letopis", "/atar"])).toEqual(["letopis", "atar"]);
});

test("every section of the spec is live and every collection linkable", async () => {
  const { isEnabled } = await import("@/lib/content/routes");
  for (const r of ["/loze", "/atar", "/crkva", "/zivot", "/ljudi", "/spomen", "/brojevi", "/dokumenti", "/galerija", "/recnik", "/o-knjigama"]) expect(isEnabled(r)).toBe(true);
  expect(linkableCollections()).toEqual(["letopis", "atar", "crkva", "zivot", "ljudi", "spomen", "dokumenti", "brojevi"]);
});

test("the footer lists Људи · Спомен · Бројеви · Документи · Галерија · Речник · О књигама", async () => {
  const { renderToString } = await import("react-dom/server");
  const { Footer } = await import("@/components/layout/Footer");
  const html = renderToString(Footer());
  const more = [...html.matchAll(/href="\/(ljudi|spomen|brojevi|dokumenti|galerija|recnik|o-knjigama)"/g)].map((m) => m[1]);
  expect(more).toEqual(["ljudi", "spomen", "brojevi", "dokumenti", "galerija", "recnik", "o-knjigama"]);
});

test("the navigation reads Летопис · Лозе · Атар · Црква · Живот", async () => {
  const { renderToString } = await import("react-dom/server");
  const { Nav } = await import("@/components/layout/Nav");
  const html = renderToString(Nav());
  const labels = [...html.matchAll(/<a [^>]*href="\/(letopis|loze|atar|crkva|zivot)"[^>]*>([^<]+)</g)].map((m) => m[2]);
  expect(labels).toEqual(["Летопис", "Лозе", "Атар", "Црква", "Живот"]);
});

test("on a phone the five nav items get a row of their own under the logo, so none is cut off", async () => {
  const { renderToString } = await import("react-dom/server");
  const { Nav } = await import("@/components/layout/Nav");
  const html = renderToString(Nav());
  expect(html).toMatch(/<header class="[^"]*\bflex-wrap\b[^"]*sm:flex-nowrap/);
  expect(html).toMatch(/<nav [^>]*class="[^"]*\bw-full\b[^"]*\bjustify-between\b[^"]*sm:w-auto/);
});
