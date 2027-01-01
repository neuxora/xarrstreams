import { createFileRoute } from "@tanstack/react-router";
import { cacheHeaders, SITE_URL } from "../page";

const ROBOTS = `User-Agent: *
Allow: /
Disallow: /api/
Disallow: /watch/
Disallow: /person/
Disallow: /collection/
Disallow: /my-list

User-Agent: GPTBot
User-Agent: CCBot
User-Agent: Bytespider
User-Agent: ClaudeBot
User-Agent: Amazonbot
User-Agent: meta-externalagent
User-Agent: meta-webindexer
User-Agent: OAI-SearchBot
User-Agent: anthropic-ai
Disallow: /

Sitemap: ${SITE_URL}/sitemap.xml
`;

export const Route = createFileRoute("/robots.txt")({
  server: {
    handlers: {
      GET: () =>
        new Response(ROBOTS, {
          headers: { "Content-Type": "text/plain", ...cacheHeaders(86400) },
        }),
    },
  },
});
