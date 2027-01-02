import { z } from "zod";
import { matchAnimeEpisode, type AnimeEpisodeMatch } from "@/lib/ani-zip";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import {
  getSubtitleLanguageLabel,
  normalizeSubtitleLangCode,
  type SubtitleTrack,
} from "@/lib/subtitles";
import { getTmdbImdbId } from "@/lib/tmdb";

const searchQuerySchema = z.object({
  mediaType: z.enum(["movie", "tv", "anime"]),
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

interface WyzieSubtitleItem {
  id?: string;
  url?: string;
  language?: string;
  display?: string;
  format?: string;
  ai?: boolean;
  source?: string;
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
    key: apiKey,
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
      "User-Agent": "XarrStreams/1.0",
    },
    signal: AbortSignal.timeout(8_000),
  });
  if (res.status === 404) return [];
  if (!res.ok) throw new Error(`Wyzie HTTP ${res.status}`);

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
    // Alamat ini dikirim ke browser, jadi kunci API tidak boleh ikut.
    const url = new URL(item.url);
    url.searchParams.delete("key");
    const rawLang = item.language || "";
    const code = normalizeSubtitleLangCode(rawLang);
    tracks.push({
      id: `wy-${String(item.id || `${code}-${tracks.length + 1}`)}`,
      lang: code,
      langLabel: item.display?.trim() || getSubtitleLanguageLabel(rawLang || code),
      url: url.toString(),
      source: "wyzie",
    });
  }

  return tracks;
}

export async function GET(request: Request) {
  const ip = getClientIp(request);
  const rate = checkRateLimit(`subtitles-search:${ip}`, 30, 60_000);
  if (!rate.allowed) {
    return Response.json(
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
    return Response.json(
      { error: "Invalid query parameters", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { id, lang } = parsed.data;
  const wyzieKey = process.env.WYZIE_API_KEY?.trim() || "";

  try {
    const { mediaType: requestedType, season: requestedSeason = 1, episode: requestedEpisode = 1 } =
      parsed.data;
    const match: AnimeEpisodeMatch | null =
      requestedType === "anime"
        ? await matchAnimeEpisode(id, requestedEpisode)
        : {
            mediaType: requestedType,
            imdbId: null,
            tmdbId: id,
            season: requestedSeason,
            episode: requestedEpisode,
          };
    const imdbId =
      match?.imdbId ??
      (match?.tmdbId ? await getTmdbImdbId(match.mediaType, match.tmdbId) : null);
    if (!match || !imdbId) {
      return Response.json(
        { imdbId: null, tracks: [] as SubtitleTrack[] },
        {
          headers: {
            "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
          },
        }
      );
    }

    const { mediaType, season, episode, episodeTitle, title } = match;
    let tracks: SubtitleTrack[] = [];
    let failed = false;
    if (wyzieKey) {
      try {
        tracks = await fetchWyzieTracks({
          mediaType,
          imdbId,
          season,
          episode,
          lang,
          apiKey: wyzieKey,
        });
      } catch (error) {
        failed = true;
        // Hanya pesannya: alamat permintaan memuat kunci API.
        console.warn("Wyzie:", error instanceof Error ? error.message : "gagal");
      }
    }

    // Kegagalan tidak disimpan di cache, supaya pencarian berikutnya mencoba lagi.
    return Response.json(
      { imdbId, mediaType, season, episode, episodeTitle, title, tracks },
      {
        headers: failed
          ? { "Cache-Control": "no-store" }
          : {
              "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=43200",
              "Cloudflare-CDN-Cache-Control":
                "public, max-age=3600, stale-while-revalidate=43200",
            },
      }
    );
  } catch {
    return Response.json(
      { error: "Failed to fetch subtitles." },
      { status: 502 }
    );
  }
}
