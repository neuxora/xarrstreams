import { NextResponse } from "next/server";
import { z } from "zod";
import { searchAniList } from "@/lib/anilist";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { searchTmdbMulti } from "@/lib/tmdb";

const searchQuerySchema = z.object({
  q: z.string().trim().min(1).max(100),
  type: z.enum(["all", "movie", "tv", "anime"]).default("all"),
  page: z.coerce.number().int().min(1).max(50).default(1),
});

export async function GET(request: Request) {
  const ip = getClientIp(request);
  const rate = checkRateLimit(`search:${ip}`, 30, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please try again shortly." },
      { status: 429 }
    );
  }

  const { searchParams } = new URL(request.url);
  const parsed = searchQuerySchema.safeParse({
    q: searchParams.get("q") ?? "",
    type: searchParams.get("type") ?? "all",
    page: searchParams.get("page") ?? 1,
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid search query", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { q, type, page } = parsed.data;

  const [tmdbResults, animeResults] = await Promise.all([
    type === "anime"
      ? Promise.resolve([])
      : searchTmdbMulti(q, type === "all" ? "all" : type, page),
    type === "all" || type === "anime"
      ? searchAniList(q, page, 8)
      : Promise.resolve([]),
  ]);

  return NextResponse.json(
    {
      results: [...tmdbResults, ...animeResults],
      movies: tmdbResults.filter((item) => item.mediaType === "movie"),
      tv: tmdbResults.filter((item) => item.mediaType === "tv"),
      anime: animeResults,
    },
    {
      headers: {
        "Cache-Control": "public, s-maxage=1800, stale-while-revalidate=86400",
        "Cloudflare-CDN-Cache-Control":
          "public, max-age=1800, stale-while-revalidate=86400",
      },
    }
  );
}
