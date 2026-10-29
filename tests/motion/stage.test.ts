import { expect, test } from "vitest";
import { sceneMode } from "@/lib/motion/stage";

test("reduced motion always rests", () => {
  expect(sceneMode({ reduced: true, phone: false, phonePlan: "same" })).toBe("rest");
});

test("desktop with motion is live", () => {
  expect(sceneMode({ reduced: false, phone: false, phonePlan: "rest" })).toBe("live");
});

test("phone follows the scene's phone plan", () => {
  expect(sceneMode({ reduced: false, phone: true, phonePlan: "rest" })).toBe("rest");
  expect(sceneMode({ reduced: false, phone: true, phonePlan: "same" })).toBe("live");
});
