// @vitest-environment happy-dom
import { afterEach, expect, test } from "vitest";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { AtarMap, type MapPlace } from "@/components/atar/AtarMap";
import { PlaceList } from "@/components/atar/PlaceList";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
afterEach(() => document.body.replaceChildren());

const P = (slug: string, title: string, kind: MapPlace["kind"], x: number, y: number): MapPlace => ({ slug, title, kind, coords: [x, y], approx: true, href: `/atar/${slug}` });
const places = [P("rid", "Рид", "potez", 30, 45), P("donji-bunar", "Доњи бунар", "voda", 40, 60), P("veletin", "Велетин", "brdo", 90, 30), P("crkviste", "Црквиште", "objekat", 85, 50)];
const route = ["rid", "donji-bunar", "crkviste"];

test("every place is a link at its position on the sketch", () => {
  const html = renderToString(<AtarMap places={places} route={route} />);
  expect(html.match(/<a [^>]*class="atar-pt/g)).toHaveLength(4);
  expect(html).toMatch(/href="\/atar\/veletin"[^>]*style="left:90%;top:30%"|style="left:90%;top:30%"[^>]*href="\/atar\/veletin"/);
  expect(html).toContain("Положаји су приближни");
});

test("four layers start switched on; the procession route is drawn only when asked for", () => {
  const html = renderToString(<AtarMap places={places} route={route} />);
  for (const l of ["Воде", "Брда", "Потези", "Објекти"]) expect(html).toMatch(new RegExp(`aria-pressed="true"[^>]*>${l}<`));
  expect(html).toMatch(/aria-pressed="false"[^>]*>Литије</);
  expect(html).not.toContain("<polyline");
});

test("a compact map has no switches and no route", () => {
  const html = renderToString(<AtarMap places={places} route={route} compact />);
  expect(html).not.toContain("<button");
  expect(html.match(/<a [^>]*class="atar-pt/g)).toHaveLength(4);
});

async function mount() {
  const el = document.createElement("div");
  document.body.append(el);
  await act(async () => createRoot(el).render(<AtarMap places={places} route={route} />));
  const button = (label: string) => [...el.querySelectorAll("button")].find((b) => b.textContent === label)!;
  return { el, button };
}

test("switching a layer off hides its places and takes them out of the Tab order", async () => {
  const { el, button } = await mount();
  await act(async () => button("Воде").click());
  expect(button("Воде").getAttribute("aria-pressed")).toBe("false");
  const water = el.querySelector<HTMLAnchorElement>('a[href="/atar/donji-bunar"]')!;
  expect(water.hidden).toBe(true);
  expect(water.tabIndex).toBe(-1);
  expect(el.querySelector<HTMLAnchorElement>('a[href="/atar/rid"]')!.hidden).toBe(false);
});

test("the route goes through its stops in order", async () => {
  const { el, button } = await mount();
  await act(async () => button("Литије").click());
  const pts = el.querySelector("polyline")!.getAttribute("points")!.trim().split(/\s+/);
  expect(pts).toEqual(["30,45", "40,60", "85,50"]);
  expect(el.textContent).toContain("Рид → Доњи бунар → Црквиште");
});

test("the list groups places by kind and gives the other names with their source", () => {
  const html = renderToString(<PlaceList places={places} names={[{ name: "Ступ", text: "њива јужно од села", source: "Јевтић 2020, део 1" }]} />);
  expect(html).toMatch(/Воде[^]*Доњи бунар[^]*Брда[^]*Велетин[^]*Потези[^]*Рид[^]*Објекти[^]*Црквиште/);
  expect(html).toMatch(/Ступ[^]*њива јужно од села[^]*Јевтић 2020, део 1/);
});

test("on a tap, the first touch shows the name and the second opens the place; a key press opens it at once", async () => {
  const { el } = await mount();
  const rid = el.querySelector<HTMLAnchorElement>('a[href="/atar/rid"]')!;
  const tap = () => {
    const ev = new MouseEvent("click", { bubbles: true, cancelable: true, detail: 1 });
    rid.dispatchEvent(ev);
    return ev.defaultPrevented;
  };
  let first = false;
  await act(async () => void (first = tap()));
  expect(first).toBe(true);
  expect(rid.classList.contains("sel")).toBe(true);
  let second = true;
  await act(async () => void (second = tap()));
  expect(second).toBe(false);
  const key = new MouseEvent("click", { bubbles: true, cancelable: true, detail: 0 });
  el.querySelector('a[href="/atar/veletin"]')!.dispatchEvent(key);
  expect(key.defaultPrevented).toBe(false);
});
