import { defineConfig } from "vitest/config";

export default defineConfig({
  build: {
    target: "es2017",
    minify: false,
    lib: {
      entry: {
        index: "src/index.ts",
        "crypto-node": "src/crypto-node.ts",
        "crypto-web": "src/crypto-web.ts"
      },
      formats: ["es", "cjs"],
      fileName: (format, name) => name + (format === "es" ? ".mjs" : ".js")
    },
    rolldownOptions: { external: ["crypto"] }
  },
  test: {
    coverage: {
      include: ["src/**/*.ts"],
      exclude: ["src/__tests__/**"],
      reporter: ["text", "lcov"]
    }
  }
});
