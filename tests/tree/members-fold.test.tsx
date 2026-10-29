// @vitest-environment happy-dom
import { afterEach, expect, test, vi } from "vitest";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { MembersFold } from "@/components/tree/MembersFold";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
afterEach(() => vi.unstubAllGlobals());

const phone = (yes: boolean) => vi.stubGlobal("matchMedia", (q: string) => ({ matches: yes && q.includes("max-width"), addEventListener() {}, removeEventListener() {} }));

test("the server page has the whole list open, under a heading that names the count", () => {
  const html = renderToString(<MembersFold count={151}><ol /></MembersFold>);
  expect(html).toMatch(/<details[^>]*open=""/);
  expect(html).toMatch(/<summary[^>]*>[^]*<h2[^>]*id="clanovi"[^>]*>Сви чланови, по коленима<\/h2>[^]*151 особа[^]*<\/summary>/);
});

async function mount() {
  const el = document.createElement("div");
  document.body.append(el);
  await act(async () => createRoot(el).render(<MembersFold count={3}><ol /></MembersFold>));
  return el.querySelector("details")!;
}

test("on a phone the list starts folded", async () => {
  phone(true);
  expect((await mount()).open).toBe(false);
});

test("on a wide screen the list stays open", async () => {
  phone(false);
  expect((await mount()).open).toBe(true);
});
