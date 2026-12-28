import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl =
    process.env.NEXT_PUBLIC_SITE_URL || "https://xarrstreams.neuxie.my.id";

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/", "/watch/", "/person/", "/collection/", "/my-list"],
      },
      {
        userAgent: [
          "GPTBot",
          "CCBot",
          "Bytespider",
          "ClaudeBot",
          "Amazonbot",
          "meta-externalagent",
          "meta-webindexer",
          "OAI-SearchBot",
          "anthropic-ai",
        ],
        disallow: "/",
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
