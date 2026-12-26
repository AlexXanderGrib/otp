import js from "@eslint/js";
import { defineConfig } from "eslint/config";
import tseslint from "typescript-eslint";

export default defineConfig(
  js.configs.recommended,
  {
    files: [
      "site/client.js",
      "site/codes.js",
      "site/qr.js",
      "site/tool-common.js"
    ],
    languageOptions: {
      globals: {
        document: "readonly",
        window: "readonly",
        matchMedia: "readonly",
        localStorage: "readonly",
        navigator: "readonly",
        setTimeout: "readonly",
        fetch: "readonly",
        URL: "readonly",
        Blob: "readonly",
        clearTimeout: "readonly"
      }
    },
    rules: { "no-empty": ["error", { allowEmptyCatch: true }] }
  },
  {
    files: ["src/**/*.ts"],
    extends: [tseslint.configs.recommended]
  },
  {
    files: ["**/*.mjs"],
    languageOptions: {
      globals: { console: "readonly", process: "readonly", URL: "readonly" }
    }
  }
);
