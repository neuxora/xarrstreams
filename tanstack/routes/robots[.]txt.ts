import { createFileRoute } from "@tanstack/react-router";
import robots from "@/app/robots";
import { cacheHeaders } from "../page";

const lines = (name: string, value?: string | string[]) =>
  [value ?? []].flat().map((item) => `${name}: ${item}\n`).join("");

export const Route = createFileRoute("/robots.txt")({
  server: {
    handlers: {
      GET: () => {
        const { rules, sitemap } = robots();
        const groups = [rules].flat().map(
          (rule) =>
            lines("User-Agent", rule.userAgent) +
            lines("Allow", rule.allow) +
            lines("Disallow", rule.disallow)
        );
        return new Response(`${groups.join("\n")}\n${lines("Sitemap", sitemap)}`, {
          headers: { "Content-Type": "text/plain", ...cacheHeaders(86400) },
        });
      },
    },
  },
});
