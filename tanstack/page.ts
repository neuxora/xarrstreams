const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://xarrstreams.neuxie.my.id";

interface OpenGraph {
  title: string;
  description: string;
  image?: string | null;
  width?: number;
  height?: number;
  alt?: string;
  type?: string;
}

const DEFAULT_OG: OpenGraph = {
  title: "XarrStreams — Watch & Download Movies, TV Shows & Anime",
  description:
    "Stream and discover trending films, series, and seasonal anime in a calm cinema-first interface.",
  image: "/logo-full.jpg",
  width: 1200,
  height: 630,
  alt: "XarrStreams",
  type: "website",
};

export function pageHead(title: string, description: string, og = DEFAULT_OG) {
  const image = og.image ? new URL(og.image, SITE_URL).toString() : undefined;
  const meta = [
    { name: "description", content: description },
    { property: "og:title", content: og.title },
    { property: "og:description", content: og.description },
    { property: "og:image", content: image },
    { property: "og:image:width", content: og.width?.toString() },
    { property: "og:image:height", content: og.height?.toString() },
    { property: "og:image:alt", content: og.alt },
    { property: "og:type", content: og.type },
    { name: "twitter:card", content: image ? "summary_large_image" : "summary" },
    { name: "twitter:title", content: og.title },
    { name: "twitter:description", content: og.description },
    { name: "twitter:image", content: image },
    { name: "twitter:image:width", content: og.width?.toString() },
    { name: "twitter:image:height", content: og.height?.toString() },
    { name: "twitter:image:alt", content: og.alt },
  ];
  return { meta: [{ title }, ...meta.filter((tag) => tag.content)] };
}

/** `complete` false: sebagian data TMDB/AniList kosong, jadi simpan 5 menit saja. */
export function cacheHeaders(maxAge: number, complete = true) {
  return {
    "Cache-Control": "public, max-age=0",
    "Cloudflare-CDN-Cache-Control": complete
      ? `public, max-age=${maxAge}, stale-while-revalidate=604800`
      : "public, max-age=300",
  };
}
