import { defineConfig } from "vitest/config";

export default defineConfig({
  envDir: false,
  build: {
    target: "es2022",
    lib: {
      entry: {
        index: "src/index.ts",
        "crypto-node": "src/crypto-node.ts",
        "crypto-web": "src/crypto-web.ts"
      },
      formats: ["es"],
      fileName: (_, name) => name + ".js"
    },
    rolldownOptions: {
      external: ["node:crypto"],
      output: {
        minify: { compress: false, mangle: { keepNames: true }, codegen: true }
      }
    }
  },
  test: {
    coverage: {
      include: ["src/**/*.ts"],
      exclude: ["src/__tests__/**"],
      reporter: ["text", "lcov"]
    }
  }
});
