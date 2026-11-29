import { NextResponse } from "next/server";
import { z } from "zod";
import { getAnimeTrailerKey } from "@/lib/anilist";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { getTmdbTrailerKey } from "@/lib/tmdb";

const trailerQuerySchema = z.object({
  type: z.enum(["movie", "tv", "anime"]),
  id: z.coerce.number().int().positive(),
});

export async function GET(request: Request) {
  const ip = getClientIp(request);
  const rate = checkRateLimit(`trailer:${ip}`, 30, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please try again shortly." },
      { status: 429 }
    );
  }

  const { searchParams } = new URL(request.url);
  const parsed = trailerQuerySchema.safeParse({
    type: searchParams.get("type"),
    id: searchParams.get("id"),
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid trailer parameters" },
      { status: 400 }
    );
  }

  const { type, id } = parsed.data;
  const youtubeKey =
    type === "anime"
      ? await getAnimeTrailerKey(id)
      : await getTmdbTrailerKey(type, id);

  return NextResponse.json(
    { youtubeKey },
    {
      headers: {
        "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800",
        "Cloudflare-CDN-Cache-Control":
          "public, max-age=86400, stale-while-revalidate=604800",
      },
    }
  );
}
