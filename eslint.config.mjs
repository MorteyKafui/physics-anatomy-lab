// Shared lint rules for the TypeScript packages. Apps use eslint-config-next instead.
import { defineConfig, globalIgnores } from "eslint/config";
import tseslint from "typescript-eslint";

export default defineConfig([
  globalIgnores([
    "**/node_modules/**",
    "**/.next/**",
    "**/.open-next/**",
    "**/.wrangler/**",
    "**/dist/**",
    "**/.turbo/**",
    "research/**",
    // The Anatomy kit, vendored unchanged from the skill.
    "**/apparatus/kit/**",
  ]),
  {
    files: ["**/*.{ts,tsx}"],
    extends: [tseslint.configs.recommended],
    rules: {
      "no-console": ["warn", { allow: ["warn", "error"] }],
      eqeqeq: ["error", "always"],
    },
  },
]);
