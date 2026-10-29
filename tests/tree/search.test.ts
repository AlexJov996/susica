import { expect, test } from "vitest";
import { foldName, nameMatches } from "@/lib/tree/search";

test("Latin input finds a Cyrillic name", () => {
  expect(nameMatches("Велимир", "Velimir")).toBe(true);
  expect(nameMatches("Велимир", "vel")).toBe(true);
  expect(nameMatches("Срђан", "Srđan")).toBe(true);
});

test("Latin without diacritics finds the name too", () => {
  expect(nameMatches("Срђан", "srdjan")).toBe(true);
  expect(nameMatches("Срђан", "srdan")).toBe(true);
  expect(nameMatches("Живко", "zivko")).toBe(true);
  expect(nameMatches("Љубица", "ljub")).toBe(true);
});

test("Cyrillic input still works, any case", () => {
  expect(nameMatches("Велимир", "вели")).toBe(true);
  expect(nameMatches("Велимир", "ВЕЛ")).toBe(true);
});

test("a later word of the name matches, the middle of a word does not", () => {
  expect(nameMatches("Ана Марија", "mar")).toBe(true);
  expect(nameMatches("Велимир", "limir")).toBe(false);
});

test("empty query matches nothing", () => {
  expect(nameMatches("Велимир", "  ")).toBe(false);
});

test("fold is the same for both scripts", () => {
  expect(foldName("Ђорђе Шћекић")).toBe(foldName("Đorđe Šćekić"));
});
