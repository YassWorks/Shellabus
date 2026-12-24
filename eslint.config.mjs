import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const browserGlobals = [
  "window",
  "document",
  "navigator",
  "location",
  "localStorage",
  "sessionStorage",
  "indexedDB",
  "fetch",
  "alert",
  "DOMParser",
  "Image",
  "Worker",
];

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      "@typescript-eslint/no-unused-vars": ["error", { varsIgnorePattern: "^_" }],
      "no-eval": "error",
      "no-implied-eval": "error",
      "no-new-func": "error",
      // The site is a static export, so there is no image optimizer behind next/image.
      "@next/next/no-img-element": "off",
    },
  },
  {
    // The course logic runs in the browser, in a worker and in Node, so it stays plain TypeScript.
    files: ["src/core/**", "src/questions/**/definition.ts", "src/questions/registry.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            { regex: "^(react|react-dom|next|idb)($|/)", message: "Core has no UI or storage." },
            { regex: "^@/(app|components|storage|lib)($|/)", message: "Core stands alone." },
            { regex: "(^|/)components?$", message: "Core stands alone." },
            { regex: "^node:", message: "Core also runs in the browser." },
          ],
        },
      ],
      "no-restricted-globals": ["error", ...browserGlobals],
    },
  },
  globalIgnores([
    ".next/**",
    "out/**",
    "next-env.d.ts",
    ".claude/**",
    "src/components/ui/**",
    "test-results/**",
    "playwright-report/**",
  ]),
]);

export default eslintConfig;
