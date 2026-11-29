import { NextResponse } from "next/server";
import { z } from "zod";
import { getAnimeDetail } from "@/lib/anilist";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { getRecommendationsForTitle } from "@/lib/tmdb";
import type { MediaItem } from "@/types/media";

const querySchema = z.object({
  type: z.enum(["movie", "tv", "anime"]),
  id: z.coerce.number().int().positive(),
});

export async function GET(request: Request) {
  const ip = getClientIp(request);
  const rate = checkRateLimit(`recommendations:${ip}`, 40, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please try again shortly." },
      { status: 429 }
    );
  }

  const { searchParams } = new URL(request.url);
  const parsed = querySchema.safeParse({
    type: searchParams.get("type"),
    id: searchParams.get("id"),
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid recommendations parameters" },
      { status: 400 }
    );
  }

  const { type, id } = parsed.data;
  let items: MediaItem[] = [];

  if (type === "anime") {
    const detail = await getAnimeDetail(id);
    items = detail?.recommendations || [];
  } else {
    items = await getRecommendationsForTitle(type, id);
  }

  return NextResponse.json(
    { items },
    {
      headers: {
        "Cache-Control": "public, s-maxage=21600, stale-while-revalidate=86400",
        "Cloudflare-CDN-Cache-Control":
          "public, max-age=21600, stale-while-revalidate=86400",
      },
    }
  );
}
