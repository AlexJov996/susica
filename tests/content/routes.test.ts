import { expect, test } from "vitest";
import { linkableCollections } from "@/lib/content/routes";

test("only collections whose route is enabled are linkable", () => {
  expect(linkableCollections(["/", "/letopis"])).toEqual(["letopis"]);
});

test("enabling a route makes its collection linkable", () => {
  expect(linkableCollections(["/", "/letopis", "/atar"])).toEqual(["letopis", "atar"]);
});

test("Лозе is live and does not add a wiki collection", async () => {
  const { isEnabled } = await import("@/lib/content/routes");
  expect(isEnabled("/loze")).toBe(true);
  expect(linkableCollections()).toEqual(["letopis"]);
});
