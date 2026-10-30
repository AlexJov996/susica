import { afterEach, expect, test, vi } from "vitest";
import { NextRequest } from "next/server";
import { middleware } from "@/middleware";

afterEach(() => vi.unstubAllEnvs());

const req = (path: string) => new NextRequest(new URL(path, "http://localhost:3000"));

test("redirects to /pristup without the access cookie", async () => {
  vi.stubEnv("SITE_ACCESS_TOKEN", "tajna");
  const res = await middleware(req("/letopis"));
  expect(res.headers.get("location")).toContain("/pristup");
});

test("lets requests through outside production when SITE_ACCESS_DISABLED=1", async () => {
  vi.stubEnv("NODE_ENV", "development");
  vi.stubEnv("SITE_ACCESS_DISABLED", "1");
  const res = await middleware(req("/letopis"));
  expect(res.headers.get("location")).toBeNull();
});

test("never bypasses in production even with SITE_ACCESS_DISABLED=1", async () => {
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("SITE_ACCESS_DISABLED", "1");
  vi.stubEnv("SITE_ACCESS_TOKEN", "tajna");
  const res = await middleware(req("/letopis"));
  expect(res.headers.get("location")).toContain("/pristup");
});
