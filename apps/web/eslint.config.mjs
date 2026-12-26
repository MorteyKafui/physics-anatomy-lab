import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores([
    ".next/**",
    ".open-next/**",
    ".wrangler/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "public/sw.js",
    "pwa/.sw.bundled.js",
    // The stageshow kit, vendored unchanged from the skill (MIT; see its LICENSE)
    "src/app/_landing/stageshow-kit/**",
  ]),
]);
