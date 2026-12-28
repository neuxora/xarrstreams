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

interface WyzieSubtitleItem {
  id?: string;
  url?: string;
  language?: string;
  display?: string;
  format?: string;
  ai?: boolean;
  source?: string;
}

async function fetchOpenSubtitlesTracks(
  mediaType: "movie" | "tv",
  imdbId: string,
  season: number,
  episode: number
): Promise<SubtitleTrack[]> {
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
  if (!res.ok) return [];

  const json = (await res.json()) as { subtitles?: StremioSubtitleItem[] };
  const rawItems = Array.isArray(json.subtitles) ? json.subtitles : [];
  const tracks: SubtitleTrack[] = [];

  for (const item of rawItems) {
    if (!item || typeof item.url !== "string" || !item.url.startsWith("https://")) {
      continue;
    }
    const code = normalizeSubtitleLangCode(item.lang || "");
    tracks.push({
      id: `os-${String(item.id || `${code}-${tracks.length + 1}`)}`,
      lang: code,
      langLabel: getSubtitleLanguageLabel(item.lang || code),
      url: item.url,
      source: "opensubtitles",
    });
  }

  return tracks;
}

async function fetchWyzieTracks(params: {
  mediaType: "movie" | "tv";
  imdbId: string;
  season: number;
  episode: number;
  lang?: string;
  apiKey: string;
}): Promise<SubtitleTrack[]> {
  const { mediaType, imdbId, season, episode, lang, apiKey } = params;
  const query = new URLSearchParams({
    id: imdbId,
    format: "srt",
    sort: "downloads",
  });
  if (mediaType === "tv") {
    query.set("season", String(season));
    query.set("episode", String(episode));
  }
  if (lang) {
    query.set("language", lang === "en" ? "en" : `${lang},en`);
  }

  const res = await fetch(`https://sub.wyzie.io/search?${query.toString()}`, {
    headers: {
      Accept: "application/json",
      "X-Wyzie-Key": apiKey,
      "User-Agent": "XarrStreams/1.0",
    },
    next: { revalidate: 3600 },
  });
  if (!res.ok) return [];

  const raw = (await res.json()) as unknown;
  const items = Array.isArray(raw) ? (raw as WyzieSubtitleItem[]) : [];
  const tracks: SubtitleTrack[] = [];

  for (const item of items) {
    if (!item || typeof item.url !== "string" || !item.url.startsWith("https://")) {
      continue;
    }
    if (item.ai === true || item.source === "ai") {
      continue;
    }
    const rawLang = item.language || "";
    const code = normalizeSubtitleLangCode(rawLang);
    tracks.push({
      id: `wy-${String(item.id || `${code}-${tracks.length + 1}`)}`,
      lang: code,
      langLabel: item.display?.trim() || getSubtitleLanguageLabel(rawLang || code),
      url: item.url,
      source: "wyzie",
    });
  }

  return tracks;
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
  const wyzieKey = process.env.WYZIE_API_KEY?.trim() || "";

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

    const tasks: Array<Promise<SubtitleTrack[]>> = [
      fetchOpenSubtitlesTracks(mediaType, imdbId, season, episode),
    ];
    if (wyzieKey) {
      tasks.push(
        fetchWyzieTracks({
          mediaType,
          imdbId,
          season,
          episode,
          lang,
          apiKey: wyzieKey,
        })
      );
    }

    const settled = await Promise.allSettled(tasks);
    const combined: SubtitleTrack[] = [];
    for (const result of settled) {
      if (result.status === "fulfilled") {
        combined.push(...result.value);
      }
    }

    const targetLang = lang ? normalizeSubtitleLangCode(lang) : null;
    const scoreTrack = (track: SubtitleTrack): number => {
      const langRank =
        targetLang && track.lang === targetLang
          ? 0
          : track.lang === "id"
            ? 10
            : track.lang === "en"
              ? 20
              : track.lang === "ms"
                ? 30
                : 40;
      const sourceRank = track.source === "wyzie" ? 0 : 1;
      return langRank + sourceRank;
    };

    const sorted = combined
      .sort(
        (a, b) =>
          scoreTrack(a) - scoreTrack(b) || a.langLabel.localeCompare(b.langLabel)
      )
      .slice(0, 60);

    return NextResponse.json(
      {
        imdbId,
        providers: {
          wyzie: Boolean(wyzieKey),
          opensubtitles: true,
        },
        tracks: sorted,
      },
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
