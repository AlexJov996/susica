import { expect, test } from "vitest";
import { linkableCollections } from "@/lib/content/routes";

test("only collections whose route is enabled are linkable", () => {
  expect(linkableCollections(["/", "/letopis"])).toEqual(["letopis"]);
});

test("enabling a route makes its collection linkable", () => {
  expect(linkableCollections(["/", "/letopis", "/atar"])).toEqual(["letopis", "atar"]);
});
