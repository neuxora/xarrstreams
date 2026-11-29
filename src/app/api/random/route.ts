import { NextResponse } from "next/server";
import { z } from "zod";
import { getTopAllTimeAnime, getTrendingAnime } from "@/lib/anilist";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { getDiscoverMedia, getTrendingAll } from "@/lib/tmdb";
import { buildWatchHref } from "@/lib/urls";
import type { MediaItem } from "@/types/media";

const randomQuerySchema = z.object({
  type: z.enum(["all", "movie", "tv", "anime"]).default("all"),
  genres: z.string().max(40).optional(),
});

export async function GET(request: Request) {
  const ip = getClientIp(request);
  const rate = checkRateLimit(`random:${ip}`, 30, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please try again shortly." },
      { status: 429 }
    );
  }

  const { searchParams } = new URL(request.url);
  const parsed = randomQuerySchema.safeParse({
    type: searchParams.get("type") ?? "all",
    genres: searchParams.get("genres") ?? undefined,
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid random picker parameters" },
      { status: 400 }
    );
  }

  const { type, genres } = parsed.data;
  let pool: MediaItem[] = [];

  if (type === "anime") {
    const [top, trending] = await Promise.all([
      getTopAllTimeAnime(20),
      getTrendingAnime(15),
    ]);
    pool = [...top, ...trending];
  } else if (genres && genres.trim().length > 0) {
    const page = Math.floor(Math.random() * 3) + 1;
    pool = await getDiscoverMedia({
      mediaType: type === "tv" ? "tv" : "movie",
      genre: genres,
      minRating: 7,
      page,
    });
  } else {
    const [tmdbTrending, animeTrending] = await Promise.all([
      getTrendingAll(),
      getTrendingAnime(16),
    ]);
    pool =
      type === "movie"
        ? tmdbTrending.filter((i) => i.mediaType === "movie")
        : type === "tv"
        ? tmdbTrending.filter((i) => i.mediaType === "tv")
        : [...tmdbTrending, ...animeTrending];
  }

  if (pool.length === 0) {
    const fallbackAnime = await getTrendingAnime(16);
    pool = fallbackAnime;
  }

  if (pool.length === 0) {
    return NextResponse.json({
      item: null,
      watchHref: "/watch/movie/438631",
    });
  }

  const chosen = pool[Math.floor(Math.random() * pool.length)];
  return NextResponse.json(
    {
      item: chosen,
      watchHref: buildWatchHref(chosen),
    },
    {
      headers: {
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
        "Cloudflare-CDN-Cache-Control":
          "public, max-age=60, stale-while-revalidate=300",
      },
    }
  );
}
