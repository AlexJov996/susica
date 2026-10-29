import { expect, test } from "vitest";
import { linkableCollections } from "@/lib/content/routes";

test("only collections whose route is enabled are linkable", () => {
  expect(linkableCollections(["/", "/letopis"])).toEqual(["letopis"]);
});

test("enabling a route makes its collection linkable", () => {
  expect(linkableCollections(["/", "/letopis", "/atar"])).toEqual(["letopis", "atar"]);
});

test("Лозе, Атар and Црква are live; only Атар and Црква add wiki collections", async () => {
  const { isEnabled } = await import("@/lib/content/routes");
  for (const r of ["/loze", "/atar", "/crkva"]) expect(isEnabled(r)).toBe(true);
  expect(linkableCollections()).toEqual(["letopis", "atar", "crkva"]);
});

test("the navigation reads Летопис · Лозе · Атар · Црква", async () => {
  const { renderToString } = await import("react-dom/server");
  const { Nav } = await import("@/components/layout/Nav");
  const html = renderToString(Nav());
  const labels = [...html.matchAll(/<a [^>]*href="\/(letopis|loze|atar|crkva|zivot)"[^>]*>([^<]+)</g)].map((m) => m[2]);
  expect(labels).toEqual(["Летопис", "Лозе", "Атар", "Црква"]);
});
