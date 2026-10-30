// @vitest-environment happy-dom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, test } from "vitest";
import { CoordsPicker } from "@/components/admin/CoordsPicker";
import { adminPlaces } from "@/lib/admin/atar";
import { coordsChange, nudge, pointAt } from "@/lib/admin/coords";
import { specsFor } from "@/lib/admin/schema";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const rect = { left: 100, top: 50, width: 800, height: 600 };

test("a click on the sketch is a point in percent, one decimal, kept inside the sketch", () => {
  expect(pointAt(500, 350, rect)).toEqual([50, 50]);
  expect(pointAt(101, 51, rect)).toEqual([0.1, 0.2]);
  expect(pointAt(50, 700, rect)).toEqual([0, 100]);
});

test("arrow keys move a point half a percent, never out of the sketch", () => {
  expect(nudge([50, 50], 1, 0)).toEqual([50.5, 50]);
  expect(nudge([0, 100], -1, 1)).toEqual([0, 100]);
});

test("every place of the land is listed with its file, position and kind", async () => {
  const places = await adminPlaces();
  expect(places.length).toBe(46);
  for (const p of places) {
    expect(p.path).toMatch(/^wiki\/atar\/[^_][^/]*\.md$/);
    expect(p.coords).toHaveLength(2);
    expect(["voda", "brdo", "potez", "objekat"]).toContain(p.kind);
  }
});

test("a moved place is a position change the owner can see; anything else is not", () => {
  const specs = specsFor("wiki/atar/alcin.md", { type: "mesto" });
  expect(coordsChange(specs, { coords: [55, 22] }, { coords: [57.5, 20] })).toEqual({ before: [55, 22], after: [57.5, 20] });
  expect(coordsChange(specs, { coords: [55, 22] }, { coords: [55, 22] })).toBeNull();
  expect(coordsChange(specsFor("wiki/zivot/skola.md", { type: "tema" }), {}, {})).toBeNull();
});

test("clicking the sketch moves the place there; the other places stay as they are", async () => {
  let last: [number, number] | null = [55, 22];
  const el = document.createElement("div");
  document.body.append(el);
  const root = createRoot(el);
  await act(async () => root.render(<CoordsPicker value={last} onChange={(v) => (last = v)} others={[{ slug: "b", title: "Брдо", coords: [10, 10] }]} />));
  const stage = el.querySelector<HTMLElement>(".cp-stage")!;
  stage.getBoundingClientRect = () => ({ ...rect, right: 900, bottom: 650, x: 100, y: 50, toJSON: () => ({}) }) as DOMRect;
  await act(async () => void stage.dispatchEvent(new MouseEvent("click", { clientX: 300, clientY: 200, bubbles: true })));
  expect(last).toEqual([25, 25]);
  expect(el.querySelectorAll(".cp-other")).toHaveLength(1);
  const mine = el.querySelector<HTMLElement>(".cp-mine")!;
  // dragging the point: down on it, move anywhere, up
  await act(async () => void mine.dispatchEvent(new PointerEvent("pointerdown", { clientX: 540, clientY: 182, bubbles: true })));
  await act(async () => void window.dispatchEvent(new PointerEvent("pointermove", { clientX: 500, clientY: 350 })));
  await act(async () => void window.dispatchEvent(new PointerEvent("pointerup", {})));
  expect(last).toEqual([50, 50]);
  await act(async () => void mine.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true })));
  expect(last).toEqual([55.5, 22]); // the picker is controlled: the value prop (55, 22) moved half a percent
  await act(async () => root.unmount());
});

test("the admin map shows every place as a link to its form, and marks the ones with an open draft", async () => {
  const { AtarOverview } = await import("@/components/admin/AtarOverview");
  const places = (await adminPlaces()).slice(0, 3);
  const el = document.createElement("div");
  document.body.append(el);
  const root = createRoot(el);
  await act(async () => root.render(<AtarOverview places={places.map((p, i) => ({ ...p, draft: i === 1 ? "Ђорђе Јевтић: нацрт" : null }))} />));
  const dots = [...el.querySelectorAll<HTMLAnchorElement>("a.ao-pt")];
  expect(dots.map((a) => a.getAttribute("href"))).toEqual(places.map((p) => `/admin/strane/${p.path.slice(5)}`));
  expect(dots[1].classList.contains("draft")).toBe(true);
  expect(dots[0].getAttribute("aria-label")).toBe(places[0].title);
  expect(el.querySelectorAll("li a")).toHaveLength(3); // the list under the map, for places hard to hit
  await act(async () => root.unmount());
});

test("the owner sees the old position faint and the new one, joined by a line", async () => {
  const { CoordsDiff } = await import("@/components/admin/CoordsDiff");
  const el = document.createElement("div");
  document.body.append(el);
  const root = createRoot(el);
  await act(async () => root.render(<CoordsDiff before={[55, 22]} after={[57.5, 20]} />));
  expect(el.querySelector<HTMLElement>(".cd-old")!.style.left).toBe("55%");
  expect(el.querySelector<HTMLElement>(".cd-new")!.style.top).toBe("20%");
  expect(el.querySelector("line")!.getAttribute("x2")).toBe("57.5");
  await act(async () => root.unmount());
});
