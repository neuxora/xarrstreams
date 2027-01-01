import { fileURLToPath } from "node:url";
import { cloudflare } from "@cloudflare/vite-plugin";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const at = (path: string) => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
  server: { port: 3000 },
  resolve: {
    alias: { "@": at("./src") },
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
