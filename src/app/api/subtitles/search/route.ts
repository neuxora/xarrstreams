import { NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import {
  getSubtitleLanguageLabel,
  normalizeSubtitleLangCode,
  type SubtitleTrack,
} from "@/lib/subtitles";
import { getTmdbImdbId } from "@/lib/tmdb";

const searchQuerySchema = z.object({
  mediaType: z.enum(["movie", "tv"]),
  id: z.coerce.number().int().positive(),
  season: z.coerce.number().int().min(1).max(200).optional(),
  episode: z.coerce.number().int().min(1).max(5000).optional(),
  lang: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z]{2,3}$/)
    .optional(),
});

interface StremioSubtitleItem {
  id?: string;
  url?: string;
  lang?: string;
}

export async function GET(request: Request) {
  const ip = getClientIp(request);
  const rate = checkRateLimit(`subtitles-search:${ip}`, 30, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please try again shortly." },
      { status: 429 }
    );
  }

  const { searchParams } = new URL(request.url);
  const parsed = searchQuerySchema.safeParse({
    mediaType: searchParams.get("mediaType"),
    id: searchParams.get("id"),
    season: searchParams.get("season") || undefined,
    episode: searchParams.get("episode") || undefined,
    lang: searchParams.get("lang") || undefined,
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid query parameters", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { mediaType, id, season = 1, episode = 1, lang } = parsed.data;

  try {
    const imdbId = await getTmdbImdbId(mediaType, id);
    if (!imdbId) {
      return NextResponse.json(
        { imdbId: null, tracks: [] as SubtitleTrack[] },
        {
          headers: {
            "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
          },
        }
      );
    }

    const endpoint =
      mediaType === "movie"
        ? `https://opensubtitles-v3.strem.io/subtitles/movie/${encodeURIComponent(imdbId)}.json`
        : `https://opensubtitles-v3.strem.io/subtitles/series/${encodeURIComponent(`${imdbId}:${season}:${episode}`)}.json`;

    const res = await fetch(endpoint, {
      headers: {
        Accept: "application/json",
        "User-Agent": "XarrStreams/1.0",
      },
      next: { revalidate: 3600 },
    });

    if (!res.ok) {
      return NextResponse.json(
        { error: "Subtitle provider temporarily unavailable." },
        { status: 502 }
      );
    }

    const json = (await res.json()) as { subtitles?: StremioSubtitleItem[] };
    const rawItems = Array.isArray(json.subtitles) ? json.subtitles : [];

    const normalized: SubtitleTrack[] = [];
    for (const item of rawItems) {
      if (!item || typeof item.url !== "string" || !item.url.startsWith("https://")) {
        continue;
      }
      const code = normalizeSubtitleLangCode(item.lang || "");
      normalized.push({
        id: String(item.id || `${code}-${normalized.length + 1}`),
        lang: code,
        langLabel: getSubtitleLanguageLabel(item.lang || code),
        url: item.url,
        source: "opensubtitles",
      });
    }

    const targetLang = lang ? normalizeSubtitleLangCode(lang) : null;
    const scoreTrack = (track: SubtitleTrack): number => {
      if (targetLang && track.lang === targetLang) return 0;
      if (track.lang === "id") return 1;
      if (track.lang === "en") return 2;
      if (track.lang === "ms") return 3;
      return 4;
    };

    const sorted = normalized
      .sort((a, b) => scoreTrack(a) - scoreTrack(b) || a.langLabel.localeCompare(b.langLabel))
      .slice(0, 60);

    return NextResponse.json(
      { imdbId, tracks: sorted },
      {
        headers: {
          "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=43200",
          "Cloudflare-CDN-Cache-Control":
            "public, max-age=3600, stale-while-revalidate=43200",
        },
      }
    );
  } catch {
    return NextResponse.json(
      { error: "Failed to fetch subtitles." },
      { status: 502 }
    );
  }
}
