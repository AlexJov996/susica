import { expect, test } from "vitest";
import { renderToString } from "react-dom/server";
import { Odometer } from "@/components/scenes/Odometer";

const items = Array.from({ length: 12 }, (_, i) => ({
  year: String(1321 + i * 50),
  title: `Тачка ${i + 1}`,
  summary: `Сажетак ${i + 1}`,
  href: `/letopis/t${i + 1}`,
  photo: null,
}));

test("Odometer renders all items without script", () => {
  const html = renderToString(<Odometer items={items} heading="Летопис" />);
  for (const i of items) {
    expect(html).toContain(i.title);
    expect(html).toContain(`href="${i.href}"`);
  }
});

test("Odometer digit columns hold one row per item", () => {
  const html = renderToString(<Odometer items={items} heading="Летопис" />);
  expect((html.match(/data-odo-col/g) ?? []).length).toBe(4);
});
