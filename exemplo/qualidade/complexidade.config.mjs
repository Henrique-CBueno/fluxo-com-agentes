// Portão de complexidade ciclomática: reprova função com caminhos demais.
// Mude o teto com COMPLEXIDADE_MAX=12. Precisa de eslint e typescript-eslint instalados.
import { defineConfig, globalIgnores } from "eslint/config";
import tseslint from "typescript-eslint";

const maximo = Number(process.env.COMPLEXIDADE_MAX ?? 10);
if (!Number.isInteger(maximo) || maximo < 1) throw new Error("COMPLEXIDADE_MAX precisa ser um inteiro maior que zero");

export default defineConfig(
  globalIgnores(["qualidade/", "observabilidade/", "dist/", "coverage/", "reports/", ".stryker-tmp/", ".claude/"]),
  {
    files: ["**/*.{js,mjs,cjs,jsx,ts,mts,cts,tsx}"],
    languageOptions: { parser: tseslint.parser },
    // Só esta regra roda aqui: comentário eslint-disable não vale para fugir do portão.
    linterOptions: { noInlineConfig: true, reportUnusedDisableDirectives: "off" },
    rules: { complexity: ["error", { max: maximo }] },
  },
);
