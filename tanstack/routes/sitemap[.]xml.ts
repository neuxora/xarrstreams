import { createFileRoute } from "@tanstack/react-router";
import { NETWORK_HUBS } from "@/lib/hubs";
import { cacheHeaders, SITE_URL } from "../page";

const PATHS = [
  "/",
  "/movies",
  "/tv",
  "/anime",
  "/discover",
  "/upcoming",
  "/my-list",
  "/dmca",
  ...NETWORK_HUBS.map((hub) => `/hub/${hub.slug}`),
];

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: () => {
        const urls = PATHS.map(
          (path) =>
            `<url>\n<loc>${SITE_URL}${path}</loc>\n<changefreq>${path === "/" ? "daily" : "weekly"}</changefreq>\n<priority>${path === "/" ? 1 : 0.7}</priority>\n</url>\n`
        );
        return new Response(
          `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("")}</urlset>\n`,
          { headers: { "Content-Type": "application/xml", ...cacheHeaders(86400) } }
        );
      },
    },
  },
});
