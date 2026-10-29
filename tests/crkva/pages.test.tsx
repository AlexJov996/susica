import { expect, test, vi } from "vitest";
import { renderToString } from "react-dom/server";
import type { BasePage } from "@/lib/content/types";

const cin = (order: number, title: string) =>
  ({ type: "cin", slug: `${order}-c`, title, order, years: `${1300 + order}`, collection: "crkva", summary: `Сажетак ${order}.`, sources: ["Јевтић 2020, део 3"], bodyMd: "Текст чина.", bodyHtml: "", file: `${order}.md` }) as unknown as BasePage;
const titles = ["Сјај", "Испосници", "Мрак", "Темељи", "Обнова", "Повратак"];

vi.mock("@/lib/links/site", async (orig) => {
  const real = await orig<typeof import("@/lib/links/site")>();
  const site = real.assembleSite({ families: [], people: [] }, titles.map((t, i) => cin(i + 1, t)).reverse(), { linkPeople: false });
  return { ...real, getSite: async () => site };
});
vi.mock("@/lib/content/load", async (orig) => ({
  ...(await orig<typeof import("@/lib/content/load")>()),
  loadCrkvaIntro: async () => ({
    summary: "Црква Светог Димитрија.",
    sources: ["Јевтић 2020, део 3"],
    bodyHtml: "<p>Увод.</p>",
    hero: "jevtic/3-27.webp",
    plan: [{ part: "oltar", cin: 1 }, { part: "naos", cin: 4 }, { part: "pilastri", cin: 4 }],
    people: [
      { name: "Радица", role: "поп у дефтеру 1455.", cin: 1 },
      { name: "Срђан", role: "приложник", ref: "jovanovic-i-stolic/srdjan-1962", cin: 5 },
    ],
    tokens: [{ title: "Стари дуб", photo: "jevtic/3-02.webp", cin: 3, text: "Најстарији дуб." }],
  }),
}));

const { default: CrkvaPage } = await import("@/app/(novi)/crkva/page");
const { default: CinPage } = await import("@/app/(novi)/crkva/[cin]/page");

async function render(el: Promise<React.ReactElement> | React.ReactElement) {
  const { prerender } = await import("react-dom/static");
  const { prelude } = await prerender(await el);
  return new Response(prelude).text();
}

test("the church page leads to the six acts in order", async () => {
  const html = await render(CrkvaPage());
  const order = [...html.matchAll(/href="\/crkva\/(\d)-c"/g)].map((m) => m[1]);
  expect([...new Set(order)]).toEqual(["1", "2", "3", "4", "5", "6"]);
});

test("the floor plan has three parts, each a link to the act that tells it", async () => {
  const html = await render(CrkvaPage());
  const plan = html.slice(html.indexOf('class="floor-plan'), html.indexOf("</svg>", html.indexOf('class="floor-plan')));
  expect(plan.match(/<a /g)).toHaveLength(3);
  expect(plan).toMatch(/href="\/crkva\/1-c"[^>]*aria-label="Олтарска апсида/);
  expect(plan).toMatch(/href="\/crkva\/4-c"[^>]*aria-label="Наос/);
});

test("people of the church link to their tree page when they are in one, otherwise stay text", async () => {
  const html = await render(CrkvaPage());
  expect(html).toMatch(/href="\/loze\/jovanovic-i-stolic\/srdjan-1962"[^>]*>Срђан</);
  expect(html).not.toMatch(/<a [^>]*>Радица</);
  expect(html).toContain("поп у дефтеру 1455.");
});

test("a token shows its title and leads to its act", async () => {
  const html = await render(CrkvaPage());
  expect(html).toMatch(/Стари дуб[^]*Најстарији дуб\.|Најстарији дуб\.[^]*Стари дуб/);
  const li = html.slice(html.indexOf('class="tokens'));
  expect(li.slice(0, li.indexOf("</li>"))).toMatch(/href="\/crkva\/3-c"[^]*Стари дуб/);
});

test("an act page shows its years and leads to the acts on either side", async () => {
  const html = await render(CinPage({ params: Promise.resolve({ cin: "3-c" }) }));
  expect(html).toContain("1303");
  expect(html).toMatch(/href="\/crkva\/2-c"/);
  expect(html).toMatch(/href="\/crkva\/4-c"/);
  expect(html).toMatch(/href="\/crkva"[^>]*>Црква</);
});

test("the floor plan's word labels are hidden from screen readers: the linked parts already carry the names", async () => {
  const html = await render(CrkvaPage());
  const plan = html.slice(html.indexOf('class="floor-plan'), html.indexOf("</svg>", html.indexOf('class="floor-plan')));
  const texts = plan.match(/<text[^>]*>/g) ?? [];
  expect(texts.length).toBeGreaterThan(0);
  for (const t of texts) expect(t).toContain('aria-hidden="true"');
});
