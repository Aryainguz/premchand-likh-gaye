import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const at = (path: string) => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      "@": at("./src"),
      // Next resolves this marker itself; in tests it only needs to exist.
      "server-only": at("./tests/server-only.ts"),
    },
  },
  test: {
    projects: [
      { extends: true, test: { name: "unit", include: ["tests/*.test.ts"] } },
      {
        extends: true,
        test: {
          name: "live",
          include: ["tests/live/*.test.ts"],
        },
      },
    ],
  },
});
