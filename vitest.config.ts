import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": __dirname } },
  // tsconfig keeps JSX for Next ("preserve"); tests compile it with the automatic runtime
  oxc: { jsx: { runtime: "automatic" } },
  test: { include: ["tests/**/*.test.ts", "tests/**/*.test.tsx", "lib/**/*.test.ts"] },
});
