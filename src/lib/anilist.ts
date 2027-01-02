import type { PreviewDetailResponse } from "@/api/preview";
import {
  isAniListPaused,
  pauseAniList,
  readAnswer,
  saveAnswer,
  storeKey,
} from "@/lib/anilist-store";
import { getCached, setCached } from "@/lib/memory-cache";
import { startOfLocalDay } from "@/lib/week-schedule";
import type {
  AiringScheduleItem,
  AnimeDetail,
  AnimeRelation,
  MediaItem,
} from "@/types/media";

const ANILIST_ENDPOINT = "https://graphql.anilist.co";

export type AnimeSeason = "WINTER" | "SPRING" | "SUMMER" | "FALL";

export function getCurrentAnimeSeason(): { season: AnimeSeason; year: number } {
  const now = new Date();
  const month = now.getUTCMonth() + 1;
  const year = now.getUTCFullYear();
  if (month <= 3) return { season: "WINTER", year };
  if (month <= 6) return { season: "SPRING", year };
  if (month <= 9) return { season: "SUMMER", year };
  return { season: "FALL", year };
}

const sleep = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

export async function fetchAniList<T>(
  query: string,
  variables: Record<string, unknown> = {},
  ttlSeconds = 1800,
  persist = true
): Promise<T | null> {
  // AniList memblokir server kita; semua data anime diambil dari browser pengunjung.
  if (typeof window === "undefined") return null;

  const cacheKey = `anilist:${query.slice(0, 64)}:${JSON.stringify(variables)}`;
  const cached = getCached<T>(cacheKey);
  if (cached !== null) return cached;

  const key = storeKey(query, variables);
  const stored = persist ? await readAnswer<T>(key) : null;
  if (stored && Date.now() - stored.savedAt < ttlSeconds * 1000) return stored.data;
  const fallback = stored?.data ?? null;
  if (isAniListPaused()) return fallback;

  const body = JSON.stringify({ query, variables });

  const headers = {
    "Content-Type": "application/json",
    Accept: "application/json",
  };

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(ANILIST_ENDPOINT, {
        method: "POST",
        headers,
        body,
        signal: AbortSignal.timeout(8000),
      });

      if (res.status === 429 || res.status === 403) {
        pauseAniList(res.headers.get("x-ratelimit-reset"));
        return fallback;
      }
      if (res.status >= 500 && attempt === 0 && !stored) {
        await sleep(1200);
        continue;
      }
      if (!res.ok) return fallback;

      const json = (await res.json()) as { data?: T };
      if (json.data) {
        setCached(cacheKey, json.data, ttlSeconds);
        if (persist) void saveAnswer(key, json.data);
      }
      return json.data ?? fallback;
    } catch (error) {
      // Sebagian balasan 429 tidak punya header CORS, jadi di browser tampak seperti gagal jaringan.
      if (error instanceof TypeError && globalThis.navigator?.onLine) pauseAniList();
      return fallback;
    }
  }

  return fallback;
}

interface RawAniListMedia {
  id: number;
  idMal?: number | null;
  title?: {
    romaji?: string | null;
    english?: string | null;
    native?: string | null;
  };
  description?: string | null;
  format?: string | null;
  status?: string | null;
  episodes?: number | null;
  duration?: number | null;
  season?: string | null;
  seasonYear?: number | null;
  averageScore?: number | null;
  genres?: string[] | null;
  isAdult?: boolean | null;
  coverImage?: {
    large?: string | null;
    extraLarge?: string | null;
  } | null;
  bannerImage?: string | null;
  nextAiringEpisode?: {
    airingAt: number;
    timeUntilAiring: number;
    episode: number;
  } | null;
  studios?: {
    nodes?: { id: number; name: string }[];
  } | null;
}

function stripHtml(text: string | null | undefined): string {
  if (!text) return "";
  return text.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

export function getAvailableAnimeEpisodes(
  episodes: number | null | undefined,
  nextAiringEpisode?: { episode: number } | null
): number {
  if (typeof episodes === "number" && episodes > 0) return episodes;
  if (nextAiringEpisode && nextAiringEpisode.episode > 1) {
    return nextAiringEpisode.episode - 1;
  }
  return 12;
}

function mapAniListMedia(raw: RawAniListMedia): MediaItem {
  const title =
    raw.title?.english || raw.title?.romaji || raw.title?.native || "Untitled";
  const poster =
    raw.coverImage?.extraLarge || raw.coverImage?.large || null;
  const backdrop = raw.bannerImage || poster;

  return {
    key: `anime:${raw.id}`,
    id: raw.id,
    mediaType: "anime",
    title,
    overview: stripHtml(raw.description),
    posterUrl: poster,
    backdropUrl: backdrop,
    rating: raw.averageScore ? Number((raw.averageScore / 10).toFixed(1)) : 0,
    year: raw.seasonYear ? String(raw.seasonYear) : "",
    genres: raw.genres || [],
    badge: raw.nextAiringEpisode ? "New episode" : "SUB & DUB",
    episodeCount:
      raw.episodes ??
      (raw.nextAiringEpisode ? Math.max(1, raw.nextAiringEpisode.episode - 1) : null),
    nextAiringEpisode: raw.nextAiringEpisode || null,
    studio: raw.studios?.nodes?.[0]?.name || null,
    format: raw.format || null,
  };
}

const SEASONAL_QUERY = `
query GetSeasonalAnime($season: MediaSeason, $seasonYear: Int, $page: Int = 1, $perPage: Int = 20) {
  Page(page: $page, perPage: $perPage) {
    media(type: ANIME, season: $season, seasonYear: $seasonYear, sort: POPULARITY_DESC, isAdult: false) {
      id
      idMal
      title { romaji english }
      description(asHtml: false)
      format
      episodes
      averageScore
      seasonYear
      coverImage { large extraLarge }
      bannerImage
      genres
      nextAiringEpisode { airingAt timeUntilAiring episode }
      studios(isMain: true) { nodes { id name } }
    }
  }
}
`;

export async function getSeasonalAnime(
  season: AnimeSeason,
  seasonYear: number,
  perPage = 20
): Promise<MediaItem[]> {
  const data = await fetchAniList<{ Page?: { media?: RawAniListMedia[] } }>(
    SEASONAL_QUERY,
    { season, seasonYear, page: 1, perPage },
    3600
  );
  return (data?.Page?.media || []).map(mapAniListMedia);
}

export type AnimeSeasonSort = "POPULARITY_DESC" | "SCORE_DESC" | "TRENDING_DESC";
export type AnimeFormatFilter = "ALL" | "TV" | "MOVIE" | "ONA";

const SEASONAL_PAGE_QUERY = `
query GetSeasonalAnimePage(
  $season: MediaSeason!
  $seasonYear: Int!
  $page: Int = 1
  $perPage: Int = 12
  $sort: [MediaSort] = [POPULARITY_DESC]
  $format: MediaFormat
) {
  Page(page: $page, perPage: $perPage) {
    pageInfo {
      hasNextPage
    }
    media(
      type: ANIME
      season: $season
      seasonYear: $seasonYear
      sort: $sort
      format: $format
      isAdult: false
    ) {
      id
      idMal
      title { romaji english }
      description(asHtml: false)
      format
      episodes
      averageScore
      seasonYear
      coverImage { large extraLarge }
      bannerImage
      genres
      nextAiringEpisode { airingAt timeUntilAiring episode }
      studios(isMain: true) { nodes { id name } }
    }
  }
}
`;

export async function getSeasonalAnimePage(params: {
  season: AnimeSeason;
  seasonYear: number;
  page?: number;
  perPage?: number;
  sort?: AnimeSeasonSort;
  format?: AnimeFormatFilter;
}): Promise<{ items: MediaItem[]; hasNextPage: boolean }> {
  const variables: Record<string, unknown> = {
    season: params.season,
    seasonYear: params.seasonYear,
    page: params.page ?? 1,
    perPage: params.perPage ?? 12,
    sort: [params.sort ?? "POPULARITY_DESC"],
  };
  if (params.format && params.format !== "ALL") {
    variables.format = params.format;
  }

  const data = await fetchAniList<{
    Page?: {
      pageInfo?: { hasNextPage?: boolean | null } | null;
      media?: RawAniListMedia[];
    } | null;
  }>(SEASONAL_PAGE_QUERY, variables, 3600);
  if (!data && variables.page === 1) throw new Error("AniList unavailable");

  return {
    items: (data?.Page?.media || []).map(mapAniListMedia),
    hasNextPage: Boolean(data?.Page?.pageInfo?.hasNextPage),
  };
}

const TRENDING_ANIME_QUERY = `
query GetTrendingAnime($page: Int = 1, $perPage: Int = 20, $sort: [MediaSort] = [TRENDING_DESC], $format: MediaFormat) {
  Page(page: $page, perPage: $perPage) {
    media(type: ANIME, sort: $sort, format: $format, isAdult: false) {
      id
      idMal
      title { romaji english }
      description(asHtml: false)
      format
      episodes
      averageScore
      seasonYear
      coverImage { large extraLarge }
      bannerImage
      genres
      nextAiringEpisode { airingAt timeUntilAiring episode }
      studios(isMain: true) { nodes { id name } }
    }
  }
}
`;

export async function getTrendingAnime(perPage = 18): Promise<MediaItem[]> {
  const data = await fetchAniList<{ Page?: { media?: RawAniListMedia[] } }>(
    TRENDING_ANIME_QUERY,
    { page: 1, perPage, sort: ["TRENDING_DESC"] },
    3600
  );
  return (data?.Page?.media || []).map(mapAniListMedia);
}

export async function getTopAllTimeAnime(perPage = 18): Promise<MediaItem[]> {
  const data = await fetchAniList<{ Page?: { media?: RawAniListMedia[] } }>(
    TRENDING_ANIME_QUERY,
    { page: 1, perPage, sort: ["SCORE_DESC"] },
    3600
  );
  return (data?.Page?.media || []).map(mapAniListMedia);
}

export async function getAnimeMovies(perPage = 18): Promise<MediaItem[]> {
  const data = await fetchAniList<{ Page?: { media?: RawAniListMedia[] } }>(
    TRENDING_ANIME_QUERY,
    { page: 1, perPage, sort: ["POPULARITY_DESC"], format: "MOVIE" },
    3600
  );
  return (data?.Page?.media || []).map(mapAniListMedia);
}

// Satu minggu berisi sekitar 100-200 episode dan AniList memberi paling banyak 50 per halaman,
// jadi empat halaman diminta sekaligus dalam satu permintaan.
const WEEK_PAGES = [1, 2, 3, 4];
const WEEK_SCHEDULE_QUERY = `
query GetWeekSchedule($start: Int!, $end: Int!) {
${WEEK_PAGES.map(
  (page) => `  p${page}: Page(page: ${page}, perPage: 50) {
    airingSchedules(airingAt_greater: $start, airingAt_lesser: $end, sort: TIME) {
      ...AiringFields
    }
  }`
).join("\n")}
}

fragment AiringFields on AiringSchedule {
  episode
  airingAt
  media {
    id
    idMal
    title { romaji english }
    coverImage { large extraLarge }
    bannerImage
    averageScore
    popularity
    isAdult
  }
}
`;

interface RawAiringScheduleNode {
  episode: number;
  airingAt: number;
  media: (RawAniListMedia & { popularity?: number | null }) | null;
}

function mapAiringScheduleNodes(
  nodes: RawAiringScheduleNode[] | undefined
): AiringScheduleItem[] {
  return (nodes || [])
    .filter((item) => item.media && item.media.isAdult !== true)
    .map((item) => {
      const m = item.media!;
      return {
        id: m.id,
        idMal: m.idMal ?? null,
        episode: item.episode,
        airingAt: item.airingAt,
        title: m.title?.english || m.title?.romaji || "Untitled",
        posterUrl:
          m.coverImage?.extraLarge || m.coverImage?.large || m.bannerImage || null,
        bannerUrl: m.bannerImage || null,
        rating: m.averageScore ? Number((m.averageScore / 10).toFixed(1)) : 0,
        popularity: m.popularity ?? 0,
      };
    });
}

/** Jadwal tujuh hari sejak tengah malam lokal. Mengembalikan null saat AniList gagal. */
export async function getWeekSchedule(): Promise<AiringScheduleItem[] | null> {
  const now = new Date();
  const data = await fetchAniList<
    Record<string, { airingSchedules?: RawAiringScheduleNode[] } | null>
  >(
    WEEK_SCHEDULE_QUERY,
    {
      start: startOfLocalDay(now).getTime() / 1000 - 1,
      end: startOfLocalDay(now, 7).getTime() / 1000,
    },
    1800
  );
  if (!data) return null;
  return WEEK_PAGES.flatMap((page) =>
    mapAiringScheduleNodes(data[`p${page}`]?.airingSchedules)
  );
}

const STUDIO_QUERY = `
query GetAnimeByStudio($search: String!) {
  Studio(search: $search) {
    id
    name
    media(sort: POPULARITY_DESC, isMain: true, perPage: 16) {
      nodes {
        id
        idMal
        title { romaji english }
        format
        episodes
        averageScore
        seasonYear
        coverImage { large extraLarge }
        bannerImage
        genres
        isAdult
        nextAiringEpisode { airingAt timeUntilAiring episode }
      }
    }
  }
}
`;

export async function getAnimeByStudio(
  studioName: string
): Promise<MediaItem[]> {
  const data = await fetchAniList<{
    Studio?: { media?: { nodes?: RawAniListMedia[] } };
  }>(STUDIO_QUERY, { search: studioName }, 3600);

  return (data?.Studio?.media?.nodes || [])
    .filter((m) => m.isAdult !== true)
    .map(mapAniListMedia);
}

const STUDIO_PAGE_QUERY = `
query GetAnimeByStudioPage($search: String!, $page: Int = 1, $perPage: Int = 12) {
  Studio(search: $search) {
    id
    name
    media(sort: POPULARITY_DESC, isMain: true, page: $page, perPage: $perPage) {
      pageInfo {
        hasNextPage
      }
      nodes {
        id
        idMal
        title { romaji english }
        description(asHtml: false)
        format
        episodes
        averageScore
        seasonYear
        coverImage { large extraLarge }
        bannerImage
        genres
        isAdult
        nextAiringEpisode { airingAt timeUntilAiring episode }
      }
    }
  }
}
`;

export async function getAnimeByStudioPage(
  studioName: string,
  page = 1,
  perPage = 12
): Promise<{ items: MediaItem[]; hasNextPage: boolean }> {
  const data = await fetchAniList<{
    Studio?: {
      media?: {
        pageInfo?: { hasNextPage?: boolean | null } | null;
        nodes?: RawAniListMedia[];
      } | null;
    } | null;
  }>(STUDIO_PAGE_QUERY, { search: studioName, page, perPage }, 3600);
  if (!data && page === 1) throw new Error("AniList unavailable");

  const media = data?.Studio?.media;
  const items = (media?.nodes || [])
    .filter((m) => m.isAdult !== true)
    .map(mapAniListMedia);

  return {
    items,
    hasNextPage: Boolean(media?.pageInfo?.hasNextPage),
  };
}

const SEARCH_ANIME_QUERY = `
query SearchAnime($search: String!, $page: Int = 1, $perPage: Int = 12) {
  Page(page: $page, perPage: $perPage) {
    media(type: ANIME, search: $search, sort: SEARCH_MATCH, isAdult: false) {
      id
      idMal
      title { romaji english }
      description(asHtml: false)
      format
      episodes
      averageScore
      seasonYear
      coverImage { large extraLarge }
      bannerImage
      genres
      nextAiringEpisode { airingAt timeUntilAiring episode }
      studios(isMain: true) { nodes { id name } }
    }
  }
}
`;

export async function searchAniList(
  query: string,
  page = 1,
  perPage = 10
): Promise<MediaItem[]> {
  const data = await fetchAniList<{ Page?: { media?: RawAniListMedia[] } }>(
    SEARCH_ANIME_QUERY,
    { search: query, page, perPage },
    300,
    false
  );
  return (data?.Page?.media || []).map(mapAniListMedia);
}

const ANIME_DETAIL_QUERY = `
query GetAnimeDetail($id: Int!) {
  Media(id: $id, type: ANIME) {
    id
    idMal
    title { romaji english native }
    description(asHtml: false)
    format
    status
    episodes
    duration
    season
    seasonYear
    averageScore
    genres
    coverImage { extraLarge large }
    bannerImage
    nextAiringEpisode { airingAt timeUntilAiring episode }
    studios(isMain: true) { nodes { id name } }
    relations {
      edges {
        relationType(version: 2)
        node {
          id
          type
          format
          title { romaji english }
          coverImage { large }
          episodes
          seasonYear
        }
      }
    }
    recommendations(perPage: 12, sort: RATING_DESC) {
      nodes {
        mediaRecommendation {
          id
          title { romaji english }
          coverImage { large }
          averageScore
          seasonYear
        }
      }
    }
  }
}
`;

const ALLOWED_RELATIONS = new Set([
  "PREQUEL",
  "SEQUEL",
  "SIDE_STORY",
  "PARENT",
  "ALTERNATIVE",
]);

interface RawAnimeDetailResponse extends RawAniListMedia {
  relations?: {
    edges?: {
      relationType?: string;
      node?: {
        id: number;
        type?: string;
        format?: string | null;
        title?: { romaji?: string | null; english?: string | null };
        coverImage?: { large?: string | null };
        episodes?: number | null;
        seasonYear?: number | null;
      };
    }[];
  };
  recommendations?: {
    nodes?: {
      mediaRecommendation?: RawAniListMedia | null;
    }[];
  };
}

export async function getAnimeDetail(id: number): Promise<AnimeDetail | null> {
  if (!Number.isFinite(id) || id <= 0) return null;
  const data = await fetchAniList<{ Media?: RawAnimeDetailResponse }>(
    ANIME_DETAIL_QUERY,
    { id },
    3600
  );
  const m = data?.Media;
  if (!m) return null;

  const relations: AnimeRelation[] = (m.relations?.edges || [])
    .filter(
      (edge) =>
        edge.node?.type === "ANIME" &&
        edge.relationType &&
        ALLOWED_RELATIONS.has(edge.relationType)
    )
    .map((edge) => ({
      id: edge.node!.id,
      relationType: edge.relationType as AnimeRelation["relationType"],
      title:
        edge.node!.title?.english || edge.node!.title?.romaji || "Untitled",
      format: edge.node!.format || null,
      episodes: edge.node!.episodes ?? null,
      seasonYear: edge.node!.seasonYear ?? null,
      coverUrl: edge.node!.coverImage?.large || null,
    }));

  const recommendations: MediaItem[] = (m.recommendations?.nodes || [])
    .map((n) => n.mediaRecommendation)
    .filter((rec): rec is RawAniListMedia => Boolean(rec))
    .map(mapAniListMedia);

  const posterUrl = m.coverImage?.extraLarge || m.coverImage?.large || null;

  return {
    id: m.id,
    idMal: m.idMal ?? null,
    title: m.title?.english || m.title?.romaji || `Anime #${id}`,
    romajiTitle: m.title?.romaji || null,
    nativeTitle: m.title?.native || null,
    overview: stripHtml(m.description),
    format: m.format || null,
    status: m.status || null,
    episodes: m.episodes ?? null,
    availableEpisodes: getAvailableAnimeEpisodes(m.episodes, m.nextAiringEpisode),
    duration: m.duration ?? null,
    season: m.season || null,
    seasonYear: m.seasonYear ?? null,
    rating: m.averageScore ? Number((m.averageScore / 10).toFixed(1)) : 0,
    genres: m.genres || [],
    posterUrl,
    backdropUrl: m.bannerImage || posterUrl,
    studio: m.studios?.nodes?.[0]?.name || null,
    nextAiringEpisode: m.nextAiringEpisode || null,
    relations,
    recommendations,
  };
}

const ANIME_TRAILER_QUERY = `
query GetAnimeTrailer($id: Int!) {
  Media(id: $id, type: ANIME) {
    trailer {
      id
      site
    }
  }
}
`;

export async function getAnimeTrailerKey(id: number): Promise<string | null> {
  if (!Number.isFinite(id) || id <= 0) return null;
  const data = await fetchAniList<{
    Media?: { trailer?: { id?: string | null; site?: string | null } | null };
  }>(ANIME_TRAILER_QUERY, { id }, 3600);
  const trailer = data?.Media?.trailer;
  if (trailer?.site === "youtube" && trailer.id) {
    return trailer.id;
  }
  return null;
}

export async function getAnimePreview(id: number): Promise<PreviewDetailResponse> {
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

  return {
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
}

const ANIME_HUB_CORE_QUERY = `
query GetAnimeHubCore($seasonYear: Int!) {
  trending: Page(page: 1, perPage: 12) {
    media(type: ANIME, sort: [TRENDING_DESC], isAdult: false) {
      ...HubMediaFields
    }
  }
  winter: Page(page: 1, perPage: 12) {
    media(type: ANIME, season: WINTER, seasonYear: $seasonYear, sort: POPULARITY_DESC, isAdult: false) {
      ...HubMediaFields
    }
  }
  spring: Page(page: 1, perPage: 12) {
    media(type: ANIME, season: SPRING, seasonYear: $seasonYear, sort: POPULARITY_DESC, isAdult: false) {
      ...HubMediaFields
    }
  }
  summer: Page(page: 1, perPage: 12) {
    media(type: ANIME, season: SUMMER, seasonYear: $seasonYear, sort: POPULARITY_DESC, isAdult: false) {
      ...HubMediaFields
    }
  }
  fall: Page(page: 1, perPage: 12) {
    media(type: ANIME, season: FALL, seasonYear: $seasonYear, sort: POPULARITY_DESC, isAdult: false) {
      ...HubMediaFields
    }
  }
  topAllTime: Page(page: 1, perPage: 18) {
    media(type: ANIME, sort: [SCORE_DESC], isAdult: false) {
      ...HubMediaFields
    }
  }
  movies: Page(page: 1, perPage: 18) {
    media(type: ANIME, sort: [POPULARITY_DESC], format: MOVIE, isAdult: false) {
      ...HubMediaFields
    }
  }
}

fragment HubMediaFields on Media {
  id
  idMal
  title { romaji english }
  description(asHtml: false)
  format
  episodes
  averageScore
  seasonYear
  coverImage { large extraLarge }
  bannerImage
  genres
  nextAiringEpisode { airingAt timeUntilAiring episode }
  studios(isMain: true) { nodes { id name } }
}
`;

export interface AnimeHubData {
  trendingAnime: MediaItem[];
  seasonalByTab: Record<AnimeSeason, MediaItem[]>;
  topAllTime: MediaItem[];
  animeMovies: MediaItem[];
  studioMap: Record<string, MediaItem[]>;
}

export async function getAnimeHubData(
  seasonYear: number,
  studios: readonly string[]
): Promise<AnimeHubData> {
  const coreData = await fetchAniList<{
    trending?: { media?: RawAniListMedia[] };
    winter?: { media?: RawAniListMedia[] };
    spring?: { media?: RawAniListMedia[] };
    summer?: { media?: RawAniListMedia[] };
    fall?: { media?: RawAniListMedia[] };
    topAllTime?: { media?: RawAniListMedia[] };
    movies?: { media?: RawAniListMedia[] };
  }>(ANIME_HUB_CORE_QUERY, { seasonYear }, 3600);

  const studioVarDecls = studios.map((_, idx) => `$s${idx}: String!`).join(", ");
  const studioFields = studios
    .map(
      (_, idx) => `
  s${idx}: Studio(search: $s${idx}) {
    media(sort: POPULARITY_DESC, isMain: true, perPage: 16) {
      nodes {
        id
        idMal
        title { romaji english }
        format
        episodes
        averageScore
        seasonYear
        coverImage { large extraLarge }
        bannerImage
        genres
        isAdult
        nextAiringEpisode { airingAt timeUntilAiring episode }
      }
    }
  }`
    )
    .join("\n");

  const studiosQuery = `query GetAnimeHubStudios(${studioVarDecls}) {\n${studioFields}\n}`;
  const studioVariables = Object.fromEntries(
    studios.map((studio, idx) => [`s${idx}`, studio])
  );

  const studiosData =
    studios.length > 0
      ? await fetchAniList<
          Record<string, { media?: { nodes?: RawAniListMedia[] } } | null>
        >(studiosQuery, studioVariables, 3600)
      : null;

  const studioMap = Object.fromEntries(
    studios.map((studio, idx) => {
      const nodes = studiosData?.[`s${idx}`]?.media?.nodes || [];
      return [
        studio,
        nodes.filter((m) => m.isAdult !== true).map(mapAniListMedia),
      ];
    })
  );

  return {
    trendingAnime: (coreData?.trending?.media || []).map(mapAniListMedia),
    seasonalByTab: {
      WINTER: (coreData?.winter?.media || []).map(mapAniListMedia),
      SPRING: (coreData?.spring?.media || []).map(mapAniListMedia),
      SUMMER: (coreData?.summer?.media || []).map(mapAniListMedia),
      FALL: (coreData?.fall?.media || []).map(mapAniListMedia),
    },
    topAllTime: (coreData?.topAllTime?.media || []).map(mapAniListMedia),
    animeMovies: (coreData?.movies?.media || []).map(mapAniListMedia),
    studioMap,
  };
}

/** Animasi Jepang populer dari TMDB, hanya diminta saat AniList gagal. Tidak pernah melempar galat. */
export async function getBackupAnime(): Promise<MediaItem[]> {
  const url = "/api/discover?mediaType=tv&genre=16&country=JP&minRating=7";
  const cached = getCached<MediaItem[]>(url);
  if (cached) return cached;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) return [];
    const { results = [] } = (await res.json()) as { results?: MediaItem[] };
    if (results.length > 0) setCached(url, results, 3600);
    return results;
  } catch {
    return [];
  }
}
