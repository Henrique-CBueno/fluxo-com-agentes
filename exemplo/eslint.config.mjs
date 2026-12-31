import { defineConfig, globalIgnores } from "eslint/config";
import tseslint from "typescript-eslint";

export default defineConfig(
  globalIgnores([".claude/", "observabilidade/", "qualidade/", "reports/", ".stryker-tmp/"]),
  tseslint.configs.recommended,
);
