import type { StorybookConfig } from "@storybook/react-vite";

const config: StorybookConfig = {
  stories: ["../stories/**/*.stories.@(ts|tsx)"],
  framework: {
    name: "@storybook/react-vite",
    // Konfigurasi utama memuat plugin Cloudflare dan TanStack Start, yang butuh server.
    options: { builder: { viteConfigPath: ".storybook/vite.config.mts" } },
  },
  staticDirs: ["../public"],
};

export default config;
