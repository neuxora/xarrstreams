import { createFileRoute } from "@tanstack/react-router";
import sitemap from "@/app/sitemap";
import { cacheHeaders } from "../page";

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: () => {
        const urls = sitemap().map(
          ({ url, changeFrequency, priority }) =>
            `<url>\n<loc>${url}</loc>\n<changefreq>${changeFrequency}</changefreq>\n<priority>${priority}</priority>\n</url>\n`
        );
        return new Response(
          `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("")}</urlset>\n`,
          { headers: { "Content-Type": "application/xml", ...cacheHeaders(86400) } }
        );
      },
    },
  },
});
