import { NextResponse } from "next/server";
import { z } from "zod";
import { getAnimeDetail, getAnimeTrailerKey } from "@/lib/anilist";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import {
  getMovieDetail,
  getTmdbTrailerKey,
  getTvDetail,
  getTvSeasonDetail,
} from "@/lib/tmdb";
import type { CastMember, MediaItem, TvEpisode } from "@/types/media";

const previewQuerySchema = z.object({
  type: z.enum(["movie", "tv", "anime"]),
  id: z.coerce.number().int().positive(),
});

export interface PreviewDetailResponse {
  youtubeKey: string | null;
  logoUrl: string | null;
  overview: string;
  runtimeLabel: string | null;
  studio: string | null;
  genres: string[];
  cast: CastMember[];
  episodes: Array<{
    number: number;
    seasonNumber?: number;
    name: string;
    overview?: string;
    stillUrl?: string | null;
    runtime?: number | null;
  }>;
  recommendations: MediaItem[];
}

export async function GET(request: Request) {
  const ip = getClientIp(request);
  const rate = checkRateLimit(`preview:${ip}`, 40, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please try again shortly." },
      { status: 429 }
    );
  }

  const { searchParams } = new URL(request.url);
  const parsed = previewQuerySchema.safeParse({
    type: searchParams.get("type"),
    id: searchParams.get("id"),
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid preview parameters" },
      { status: 400 }
    );
  }

  const { type, id } = parsed.data;

  try {
    if (type === "movie") {
      const [detail, youtubeKey] = await Promise.all([
        getMovieDetail(id),
        getTmdbTrailerKey("movie", id),
      ]);

      const runtimeLabel = detail?.runtime
        ? `${Math.floor(detail.runtime / 60)}h ${detail.runtime % 60}m`
        : null;

      const payload: PreviewDetailResponse = {
        youtubeKey,
        logoUrl: detail?.logoUrl || null,
        overview: detail?.overview || "",
        runtimeLabel,
        studio: null,
        genres: detail?.genres.map((g) => g.name) || [],
        cast: detail?.cast.slice(0, 12) || [],
        episodes: [],
        recommendations: detail?.recommendations.slice(0, 6) || [],
      };

      return NextResponse.json(payload, {
        headers: {
          "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=43200",
          "Cloudflare-CDN-Cache-Control":
            "public, max-age=3600, stale-while-revalidate=43200",
        },
      });
    }

    if (type === "tv") {
      const [detail, youtubeKey] = await Promise.all([
        getTvDetail(id),
        getTmdbTrailerKey("tv", id),
      ]);

      const firstSeasonNum = detail?.seasons[0]?.seasonNumber ?? 1;
      const rawEps: TvEpisode[] = detail
        ? await getTvSeasonDetail(id, firstSeasonNum)
        : [];

      const seasonCount = detail?.seasons.length || 0;
      const runtimeLabel =
        seasonCount > 0
          ? `${seasonCount} Season${seasonCount > 1 ? "s" : ""}`
          : null;

      const payload: PreviewDetailResponse = {
        youtubeKey,
        logoUrl: detail?.logoUrl || null,
        overview: detail?.overview || "",
        runtimeLabel,
        studio: null,
        genres: detail?.genres.map((g) => g.name) || [],
        cast: detail?.cast.slice(0, 12) || [],
        episodes: rawEps.slice(0, 12).map((ep) => ({
          number: ep.episodeNumber,
          seasonNumber: ep.seasonNumber,
          name: ep.name,
          overview: ep.overview,
          stillUrl: ep.stillUrl,
          runtime: ep.runtime,
        })),
        recommendations: detail?.recommendations.slice(0, 6) || [],
      };

      return NextResponse.json(payload, {
        headers: {
          "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=43200",
          "Cloudflare-CDN-Cache-Control":
            "public, max-age=3600, stale-while-revalidate=43200",
        },
      });
    }

    // Anime
    const [detail, youtubeKey] = await Promise.all([
      getAnimeDetail(id),
      getAnimeTrailerKey(id),
    ]);

    const totalEps = Math.min(detail?.availableEpisodes || 0, 12);
    const episodes = Array.from({ length: totalEps }, (_, i) => ({
      number: i + 1,
      name: `Episode ${i + 1}`,
      runtime: detail?.duration ?? null,
    }));

    const runtimeLabel =
      detail?.availableEpisodes && detail.availableEpisodes > 0
        ? `${detail.availableEpisodes} Ep${detail.duration ? ` · ${detail.duration}m` : ""}`
        : detail?.duration
          ? `${detail.duration}m`
          : null;

    const payload: PreviewDetailResponse = {
      youtubeKey,
      logoUrl: null,
      overview: detail?.overview || "",
      runtimeLabel,
      studio: detail?.studio || null,
      genres: detail?.genres || [],
      cast: [],
      episodes,
      recommendations: detail?.recommendations.slice(0, 6) || [],
    };

    return NextResponse.json(payload, {
      headers: {
        "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=43200",
        "Cloudflare-CDN-Cache-Control":
          "public, max-age=3600, stale-while-revalidate=43200",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to load preview details." },
      { status: 502 }
    );
  }
}
