import { defineConfig } from "vitest/config";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  test: { include: ["tests/**/*.test.ts"], environment: "node" },
  resolve: {
    alias: {
      "@": path.resolve(root, "src"),
      // Next.js guards server modules with this package; tests run outside React Server Components.
      "server-only": path.resolve(root, "tests/server-only-stub.ts"),
    },
  },
});
