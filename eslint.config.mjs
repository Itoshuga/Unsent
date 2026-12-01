import { defineConfig, globalIgnores } from "eslint/config";
import nextPlugin from "@next/eslint-plugin-next";
import tseslint from "typescript-eslint";
import reactHooks from "eslint-plugin-react-hooks";
import prettier from "eslint-config-prettier/flat";

export default defineConfig([
  ...tseslint.configs.recommended,
  {
    files: ["**/*.{ts,tsx}"],
    plugins: { "@next/next": nextPlugin, "react-hooks": reactHooks },
    rules: {
      ...nextPlugin.configs.recommended.rules,
      ...nextPlugin.configs["core-web-vitals"].rules,
      ...reactHooks.configs.recommended.rules,
    },
  },
  prettier,
  { rules: { "@typescript-eslint/no-explicit-any": "error" } },
  {
    files: [
      "src/core/**/*.ts",
      "src/domains/**/model/**/*.ts",
      "src/domains/**/ports/**/*.ts",
    ],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: [
                "react",
                "react/**",
                "react-dom",
                "next",
                "next/**",
                "@xyflow/**",
                "zustand",
                "@supabase/**",
                "idb",
                "node:*",
                "@/app/**",
                "@/ui/**",
                "@/infrastructure/**",
                "@/features/**",
              ],
              message:
                "Business contracts must remain independent of UI and infrastructure.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["src/core/**/*.ts"],
    ignores: ["src/core/**/*.test.ts", "src/core/testing/**"],
    rules: {
      "no-restricted-globals": [
        "error",
        "Date",
        "setTimeout",
        "setInterval",
        "performance",
        "window",
        "document",
        "fetch",
      ],
      "no-restricted-syntax": [
        "error",
        {
          selector:
            "MemberExpression[object.name='Math'][property.name='random']",
          message:
            "Inject a persisted seed; narrative execution must be reproducible.",
        },
      ],
    },
  },
  globalIgnores([
    ".next/**",
    "node_modules/**",
    "coverage/**",
    "playwright-report/**",
    "test-results/**",
    "next-env.d.ts",
    "supabase/.temp/**",
  ]),
]);
