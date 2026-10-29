import { expect, test } from "vitest";
import { centuryOf, firstYear } from "@/lib/content/century";

test("first year of a range", () => expect(firstYear("1690–1737")).toBe(1690));
test("roman century label resolves to its middle", () => expect(firstYear("XIV век")).toBe(1350));
test("1455 is in the XV century", () => expect(centuryOf(1455).label).toBe("XV. век"));
test("1321 range is in the XIV century", () => expect(centuryOf("1315–1321").label).toBe("XIV. век"));
test("2020 is in the XXI century", () => expect(centuryOf(2020).n).toBe(21));

import { loadPage } from "@/lib/content/load";
import type { Tacka } from "@/lib/content/types";

test("the Jašar-pasha point (early XIX century) is listed under the XIX century", async () => {
  const t = await loadPage<Tacka>("letopis", "1830-jasar-pasa");
  expect(centuryOf(t!.year).label).toBe("XIX. век");
});
