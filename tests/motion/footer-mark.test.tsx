import { expect, test } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { renderToString } from "react-dom/server";
import { FooterMark } from "@/components/layout/FooterMark";

test("the footer name is rendered as letters, read once as text (no aria-label on a paragraph)", () => {
  const html = renderToString(<FooterMark text="Сушица" />);
  expect(html).not.toMatch(/<p[^>]*aria-label/);
  expect(html).toContain('<span class="sr-only">Сушица</span>');
  expect((html.match(/<span aria-hidden="true"/g) ?? []).length).toBe(6);
});

test("the quiet layer no longer splits or animates the footer mark per route", () => {
  const src = readFileSync(join(__dirname, "../../lib/motion/QuietLayer.tsx"), "utf-8");
  expect(src).not.toContain("data-mark");
});

test("inactive odometer notes are hidden from focus and the year stays readable to screen readers", () => {
  const css = readFileSync(join(__dirname, "../../app/globals.css"), "utf-8");
  expect(css).not.toMatch(/\.odo\.is-live \.odo-note b \{ display: none; \}/);
  expect(css).toMatch(/\.odo\.is-live \.odo-note:not\(:first-child\) \{[^}]*visibility: hidden/);
});
