import reactHooks from "eslint-plugin-react-hooks";
import tseslint from "typescript-eslint";

export default tseslint.config(
  {
    ignores: [
      ".wrangler/**",
      "dist/**",
      "tanstack/routeTree.gen.ts",
      "storybook-static/**",
      "playwright-report/**",
      "test-results/**",
    ],
  },
  tseslint.configs.recommended,
  reactHooks.configs["recommended-latest"]
);
