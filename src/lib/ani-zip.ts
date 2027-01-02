/** Nomor episode menurut TVDB/TMDB. AniList memisah tiap musim dan bagian, subtitle tidak. */
export interface AnimeEpisodeMatch {
  mediaType: "movie" | "tv";
  imdbId: string | null;
  tmdbId: number | null;
  season: number;
  episode: number;
  episodeTitle?: string;
  title?: string;
}

interface AniZipEpisode {
  seasonNumber?: number;
  episodeNumber?: number;
  title?: { en?: string | null };
}

interface AniZipResponse {
  titles?: Record<string, string | null>;
  mappings?: {
    type?: string;
    imdb_id?: string | null;
    themoviedb_id?: string | number | null;
  };
  episodes?: Record<string, AniZipEpisode | undefined>;
}

/** Null berarti anime atau episodenya tidak dikenal. */
export async function matchAnimeEpisode(
  anilistId: number,
  episode: number
): Promise<AnimeEpisodeMatch | null> {
  const res = await fetch(`https://api.ani.zip/mappings?anilist_id=${anilistId}`, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(8_000),
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`ani.zip HTTP ${res.status}`);

  const { titles, mappings, episodes } = (await res.json()) as AniZipResponse;
  const isMovie = mappings?.type === "MOVIE";
  const entry = episodes?.[String(episode)];
  if (!isMovie && (!entry?.seasonNumber || !entry.episodeNumber)) return null;

  const imdbId = mappings?.imdb_id ?? "";
  return {
    mediaType: isMovie ? "movie" : "tv",
    imdbId: /^tt\d+$/.test(imdbId) ? imdbId : null,
    tmdbId: Number(mappings?.themoviedb_id) || null,
    season: entry?.seasonNumber ?? 1,
    episode: entry?.episodeNumber ?? 1,
    episodeTitle: entry?.title?.en ?? undefined,
    title: titles?.en ?? undefined,
  };
}
