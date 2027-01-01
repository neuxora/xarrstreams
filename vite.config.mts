import { fileURLToPath } from "node:url";
import { cloudflare } from "@cloudflare/vite-plugin";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const at = (path: string) => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      "next/link": at("./tanstack/shims/link.tsx"),
      "next/navigation": at("./tanstack/shims/navigation.ts"),
      "next/dynamic": at("./tanstack/shims/dynamic.tsx"),
      "next/server": at("./tanstack/shims/server.ts"),
      "@": at("./src"),
    },
  },
  define: {
    "process.env.NEXT_PUBLIC_SITE_NAME": JSON.stringify("XarrStreams"),
    "process.env.NEXT_PUBLIC_SITE_URL": JSON.stringify("https://xarrstreams.neuxie.my.id"),
    "process.env.NEXT_PUBLIC_BRAND_COLOR": JSON.stringify("E11D48"),
    "process.env.NEXT_PUBLIC_DEFAULT_SUB": JSON.stringify("id"),
  },
  plugins: [
    cloudflare({
      configPath: "./tanstack/wrangler.jsonc",
      viteEnvironment: { name: "ssr" },
    }),
    tanstackStart({ srcDirectory: "tanstack" }),
    viteReact(),
  ],
});
