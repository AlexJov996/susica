import { expect, test, vi } from "vitest";
import { renderToString } from "react-dom/server";
import type { BasePage } from "@/lib/content/types";

const mesto = (slug: string, title: string, kind: string, coords: [number, number]) =>
  ({ type: "mesto", slug, title, kind, coords, approx: true, collection: "atar", summary: `О месту ${title}.`, sources: ["Јевтић 2020, део 1"], bodyMd: "Текст о месту.", bodyHtml: "", file: `${slug}.md` }) as unknown as BasePage;

vi.mock("@/lib/links/site", async (orig) => {
  const real = await orig<typeof import("@/lib/links/site")>();
  const site = real.assembleSite({ families: [], people: [] }, [mesto("veletin", "Велетин", "brdo", [90, 30]), mesto("alcin", "Алчин", "potez", [70, 10])], { linkPeople: false });
  return { ...real, getSite: async () => site };
});
vi.mock("@/lib/content/load", async (orig) => ({
  ...(await orig<typeof import("@/lib/content/load")>()),
  loadAtarIntro: async () => ({ summary: "Атар Сушице.", sources: ["Јевтић 2020, део 1"], bodyHtml: "<p>Сушички атар.</p>", route: [], names: [] }),
}));

const { default: AtarPage } = await import("@/app/(novi)/atar/page");
const { default: MestoPage } = await import("@/app/(novi)/atar/[mesto]/page");

test("the land page puts every place on the map and in the list", async () => {
  const html = renderToString(await AtarPage());
  expect(html.match(/href="\/atar\/veletin"/g)!.length).toBeGreaterThanOrEqual(2);
  expect(html.match(/href="\/atar\/alcin"/g)!.length).toBeGreaterThanOrEqual(2);
  expect(html).toContain("Сушички атар.");
});

// a page returns <Article>, an async server component with async parts: render it to the end
async function renderPage(el: Promise<React.ReactElement>) {
  const { prerender } = await import("react-dom/static");
  const { prelude } = await prerender(await el);
  return new Response(prelude).text();
}

test("a place page names its kind, sits under Атар, and leads to the next place by the alphabet", async () => {
  const html = await renderPage(MestoPage({ params: Promise.resolve({ mesto: "alcin" }) }));
  expect(html).toContain(">Потез<");
  expect(html).toMatch(/href="\/atar"[^>]*>Атар</);
  expect(html).toMatch(/href="\/atar\/veletin"[^]*Велетин/);
  expect(html).toMatch(/class="atar-pt[^"]*"[^>]*aria-current="page"|aria-current="page"[^>]*class="atar-pt/);
});

test("an unknown place is not found", async () => {
  await expect(MestoPage({ params: Promise.resolve({ mesto: "nema" }) })).rejects.toThrow(/NEXT_HTTP_ERROR_FALLBACK;404|NEXT_NOT_FOUND/);
});
