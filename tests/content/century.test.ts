import { expect, test } from "vitest";
import { centuryOf, firstYear } from "@/lib/content/century";

test("first year of a range", () => expect(firstYear("1690–1737")).toBe(1690));
test("roman century label resolves to its middle", () => expect(firstYear("XIV век")).toBe(1350));
test("1455 is in the XV century", () => expect(centuryOf(1455).label).toBe("XV. век"));
test("1321 range is in the XIV century", () => expect(centuryOf("1315–1321").label).toBe("XIV. век"));
test("2020 is in the XXI century", () => expect(centuryOf(2020).n).toBe(21));
