import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Cloudflare entry that imports the generated .open-next/worker.js
    "worker.ts",
    // Vendored security scanner and CI helper scripts are not app code.
    "scripts/guard.mjs",
    ".github/**",
  ]),
]);

export default eslintConfig;
