import type { MetadataRoute } from "next";
import { NETWORK_HUBS } from "@/lib/hubs";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl =
    process.env.NEXT_PUBLIC_SITE_URL || "https://xarrstreams.neuxie.my.id";

  const staticRoutes = [
    "/",
    "/movies",
    "/tv",
    "/anime",
    "/discover",
    "/upcoming",
    "/my-list",
    "/dmca",
  ];

  const hubRoutes = NETWORK_HUBS.map((hub) => `/hub/${hub.slug}`);

  return [...staticRoutes, ...hubRoutes].map((route) => ({
    url: `${baseUrl}${route}`,
    changeFrequency: route === "/" ? "daily" : "weekly",
    priority: route === "/" ? 1 : 0.7,
  }));
}
