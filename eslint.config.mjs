import { dirname } from "path";
import { fileURLToPath } from "url";
import { FlatCompat } from "@eslint/eslintrc";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const compat = new FlatCompat({
  baseDirectory: __dirname,
});

const eslintConfig = [
  {
    ignores: [
      ".next/**",
      ".open-next/**",
      ".wrangler/**",
      "dist/**",
      "tanstack/routeTree.gen.ts",
      "out/**",
      "build/**",
      "storybook-static/**",
      "playwright-report/**",
      "test-results/**",
      "starter-configs/**",
      "next-env.d.ts",
    ],
  },
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  { files: ["tanstack/**"], rules: { "@next/next/no-head-element": "off" } },
  {
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      // next.config.ts intentionally enables images.unoptimized for TMDB/AniList CDNs
      // to stay within Vercel Hobby image optimization quotas.
      "@next/next/no-img-element": "off",
    },
  },
];

export default eslintConfig;
