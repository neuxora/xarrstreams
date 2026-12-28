import { getCached, setCached } from "@/lib/memory-cache";
import type {
  CastMember,
  CollectionDetail,
  MediaItem,
  MediaReview,
  MovieDetail,
  PersonDetail,
  TvDetail,
  TvEpisode,
  UpcomingMediaItem,
} from "@/types/media";

const TMDB_BASE = "https://api.themoviedb.org/3";
const TMDB_IMAGE_BASE = "https://image.tmdb.org/t/p";

const MOVIE_GENRES: Record<number, string> = {
  28: "Action",
  12: "Adventure",
  16: "Animation",
  35: "Comedy",
  80: "Crime",
  99: "Documentary",
  18: "Drama",
  10751: "Family",
  14: "Fantasy",
  36: "History",
  27: "Horror",
  10402: "Music",
  9648: "Mystery",
  10749: "Romance",
  878: "Sci-Fi",
  10770: "TV Movie",
  53: "Thriller",
  10752: "War",
  37: "Western",
};

const TV_GENRES: Record<number, string> = {
  10759: "Action & Adventure",
  16: "Animation",
  35: "Comedy",
  80: "Crime",
  99: "Documentary",
  18: "Drama",
  10751: "Family",
  10762: "Kids",
  9648: "Mystery",
  10763: "News",
  10764: "Reality",
  10765: "Sci-Fi & Fantasy",
  10766: "Soap",
  10767: "Talk",
  10768: "War & Politics",
  37: "Western",
};

export function getTmdbPosterUrl(
  path: string | null | undefined,
  size: "w342" | "w500" = "w500"
): string | null {
  if (!path) return null;
  return `${TMDB_IMAGE_BASE}/${size}${path}`;
}

export function getTmdbBackdropUrl(
  path: string | null | undefined,
  size: "w780" | "w1280" | "original" = "w1280"
): string | null {
  if (!path) return null;
  return `${TMDB_IMAGE_BASE}/${size}${path}`;
}

export function getTmdbLogoUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  return `${TMDB_IMAGE_BASE}/w500${path}`;
}

function getApiKey(): string | null {
  const key = process.env.TMDB_API_KEY;
  if (!key || key === "your_tmdb_v3_api_key_here" || key.trim() === "") {
    return null;
  }
  return key.trim();
}

async function fetchTmdb<T>(
  endpoint: string,
  params: Record<string, string | number> = {},
  ttlSeconds = 1800
): Promise<T | null> {
  const apiKey = getApiKey();
  if (!apiKey) return null;

  const sortedParams = Object.entries(params)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k}=${v}`)
    .join("&");
  const cacheKey = `tmdb:${endpoint}?${sortedParams}`;
  const cached = getCached<T>(cacheKey);
  if (cached !== null) return cached;

  const url = new URL(`${TMDB_BASE}${endpoint}`);
  url.searchParams.set("api_key", apiKey);
  url.searchParams.set("language", "en-US");
  for (const [k, v] of Object.entries(params)) {
    url.searchParams.set(k, String(v));
  }

  try {
    const res = await fetch(url.toString(), {
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as T;
    setCached(cacheKey, json, ttlSeconds);
    return json;
  } catch {
    return null;
  }
}

interface RawTmdbItem {
  id: number;
  media_type?: string;
  title?: string;
  name?: string;
  overview?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  vote_average?: number;
  release_date?: string;
  first_air_date?: string;
  genre_ids?: number[];
}

interface RawTmdbListResponse {
  results: RawTmdbItem[];
}

function mapTmdbItem(
  raw: RawTmdbItem,
  fallbackType: "movie" | "tv",
  badge?: MediaItem["badge"]
): MediaItem {
  const mediaType =
    raw.media_type === "tv"
      ? "tv"
      : raw.media_type === "movie"
      ? "movie"
      : fallbackType;
  const genreMap = mediaType === "movie" ? MOVIE_GENRES : TV_GENRES;
  const genres = (raw.genre_ids || [])
    .map((id) => genreMap[id])
    .filter((g): g is string => Boolean(g));
  const dateStr = raw.release_date || raw.first_air_date || "";

  return {
    key: `${mediaType}:${raw.id}`,
    id: raw.id,
    mediaType,
    title: raw.title || raw.name || "Untitled",
    overview: raw.overview || "",
    posterUrl: getTmdbPosterUrl(raw.poster_path),
    backdropUrl: getTmdbBackdropUrl(raw.backdrop_path),
    rating: Number((raw.vote_average || 0).toFixed(1)),
    year: dateStr.slice(0, 4),
    genres,
    badge,
  };
}

export async function getTrendingAll(): Promise<MediaItem[]> {
  const data = await fetchTmdb<RawTmdbListResponse>("/trending/all/day");
  if (!data?.results) return [];
  return data.results
    .filter((r) => r.media_type === "movie" || r.media_type === "tv")
    .map((r, idx) =>
      mapTmdbItem(
        r,
        r.media_type === "tv" ? "tv" : "movie",
        idx < 3 ? "New release" : undefined
      )
    );
}

export async function getTrendingMovies(): Promise<MediaItem[]> {
  const data = await fetchTmdb<RawTmdbListResponse>("/trending/movie/week");
  if (!data?.results) return [];
  return data.results.map((r) => mapTmdbItem(r, "movie"));
}

export async function getTrendingTv(): Promise<MediaItem[]> {
  const data = await fetchTmdb<RawTmdbListResponse>("/trending/tv/week");
  if (!data?.results) return [];
  return data.results.map((r) => mapTmdbItem(r, "tv", "New episode"));
}

export interface DiscoverOptions {
  mediaType: "movie" | "tv";
  genre?: string;
  year?: string;
  country?: string;
  minRating?: number;
  sortBy?: string;
  page?: number;
  watchProvider?: string;
  withCompanies?: string;
  withNetworks?: string;
}

export async function getDiscoverMedia(
  options: DiscoverOptions
): Promise<MediaItem[]> {
  const params: Record<string, string | number> = {
    page: options.page ?? 1,
    sort_by: options.sortBy || "popularity.desc",
    include_adult: "false",
  };
  if (options.genre && options.genre !== "all") {
    params.with_genres = options.genre;
  }
  if (options.year && options.year !== "all") {
    if (options.mediaType === "movie") {
      params.primary_release_year = options.year;
    } else {
      params.first_air_date_year = options.year;
    }
  }
  if (options.country && options.country !== "all") {
    params.with_origin_country = options.country;
  }
  if (options.minRating && options.minRating > 0) {
    params["vote_average.gte"] = options.minRating;
    params["vote_count.gte"] = 50;
  }
  if (options.watchProvider) {
    params.with_watch_providers = options.watchProvider;
    params.watch_region = "US";
  }
  if (options.withCompanies) {
    params.with_companies = options.withCompanies;
  }
  if (options.withNetworks) {
    params.with_networks = options.withNetworks;
  }

  const data = await fetchTmdb<RawTmdbListResponse>(
    `/discover/${options.mediaType}`,
    params
  );
  if (!data?.results) return [];
  return data.results.map((r) => mapTmdbItem(r, options.mediaType));
}

interface RawTmdbImages {
  logos?: { file_path: string; iso_639_1: string | null }[];
}

function pickLogoPath(images?: RawTmdbImages): string | null {
  const logos = images?.logos;
  if (!logos || logos.length === 0) return null;
  const enLogo = logos.find((l) => l.iso_639_1 === "en");
  return (enLogo || logos[0]).file_path || null;
}

interface RawTmdbReview {
  id: string;
  author?: string;
  author_details?: {
    username?: string;
    avatar_path?: string | null;
    rating?: number | null;
  };
  content?: string;
  created_at?: string;
  url?: string;
}

function mapReviews(rawResults?: RawTmdbReview[]): MediaReview[] {
  return (rawResults || []).slice(0, 6).map((r) => {
    const rawAvatar = r.author_details?.avatar_path || null;
    let avatarUrl: string | null = null;
    if (rawAvatar) {
      if (rawAvatar.startsWith("/http")) {
        avatarUrl = rawAvatar.slice(1);
      } else if (rawAvatar.startsWith("http")) {
        avatarUrl = rawAvatar;
      } else {
        avatarUrl = `${TMDB_IMAGE_BASE}/w185${rawAvatar}`;
      }
    }
    return {
      id: r.id,
      author: r.author || r.author_details?.username || "Viewer",
      username: r.author_details?.username || "",
      avatarUrl,
      rating:
        typeof r.author_details?.rating === "number"
          ? r.author_details.rating
          : null,
      content: r.content || "",
      createdAt: (r.created_at || "").slice(0, 10),
      url: r.url || "",
    };
  });
}

interface RawMovieDetailResponse {
  id: number;
  title?: string;
  overview?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  vote_average?: number;
  release_date?: string;
  runtime?: number | null;
  genres?: { id: number; name: string }[];
  origin_country?: string[];
  belongs_to_collection?: {
    id: number;
    name: string;
    poster_path?: string | null;
    backdrop_path?: string | null;
  } | null;
  images?: RawTmdbImages;
  credits?: {
    cast?: {
      id: number;
      name: string;
      character?: string;
      profile_path?: string | null;
    }[];
  };
  recommendations?: RawTmdbListResponse;
  reviews?: { results?: RawTmdbReview[] };
}

export async function getMovieDetail(id: number): Promise<MovieDetail | null> {
  if (!Number.isFinite(id) || id <= 0) return null;
  const data = await fetchTmdb<RawMovieDetailResponse>(`/movie/${id}`, {
    append_to_response: "credits,recommendations,images,reviews",
    include_image_language: "en,null",
  });
  if (!data) return null;

  const cast: CastMember[] = (data.credits?.cast || [])
    .slice(0, 12)
    .map((c) => ({
      id: c.id,
      name: c.name,
      character: c.character || "",
      profileUrl: getTmdbPosterUrl(c.profile_path, "w342"),
    }));

  return {
    id: data.id,
    title: data.title || `Movie #${id}`,
    overview: data.overview || "",
    posterUrl: getTmdbPosterUrl(data.poster_path),
    backdropUrl: getTmdbBackdropUrl(data.backdrop_path, "original"),
    logoUrl: getTmdbLogoUrl(pickLogoPath(data.images)),
    rating: Number((data.vote_average || 0).toFixed(1)),
    year: (data.release_date || "").slice(0, 4),
    runtime: data.runtime ?? null,
    genres: data.genres || [],
    cast,
    recommendations: (data.recommendations?.results || [])
      .slice(0, 14)
      .map((r) => mapTmdbItem(r, "movie")),
    originCountry: data.origin_country || [],
    collection: data.belongs_to_collection
      ? {
          id: data.belongs_to_collection.id,
          name: data.belongs_to_collection.name,
          posterUrl: getTmdbPosterUrl(data.belongs_to_collection.poster_path),
          backdropUrl: getTmdbBackdropUrl(
            data.belongs_to_collection.backdrop_path,
            "w1280"
          ),
        }
      : null,
    reviews: mapReviews(data.reviews?.results),
  };
}

interface RawTvDetailResponse {
  id: number;
  name?: string;
  overview?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  vote_average?: number;
  first_air_date?: string;
  genres?: { id: number; name: string }[];
  origin_country?: string[];
  seasons?: {
    id: number;
    name: string;
    season_number: number;
    episode_count: number;
    poster_path?: string | null;
    air_date?: string;
  }[];
  images?: RawTmdbImages;
  credits?: {
    cast?: {
      id: number;
      name: string;
      character?: string;
      profile_path?: string | null;
    }[];
  };
  recommendations?: RawTmdbListResponse;
  reviews?: { results?: RawTmdbReview[] };
}

export async function getTvDetail(id: number): Promise<TvDetail | null> {
  if (!Number.isFinite(id) || id <= 0) return null;
  const data = await fetchTmdb<RawTvDetailResponse>(`/tv/${id}`, {
    append_to_response: "credits,recommendations,images,reviews",
    include_image_language: "en,null",
  });
  if (!data) return null;

  const seasons = (data.seasons || [])
    .filter((s) => s.season_number >= 1)
    .map((s) => ({
      id: s.id,
      name: s.name || `Season ${s.season_number}`,
      seasonNumber: s.season_number,
      episodeCount: s.episode_count || 0,
      posterUrl: getTmdbPosterUrl(s.poster_path, "w342"),
      airDate: s.air_date || "",
    }));

  const cast: CastMember[] = (data.credits?.cast || [])
    .slice(0, 12)
    .map((c) => ({
      id: c.id,
      name: c.name,
      character: c.character || "",
      profileUrl: getTmdbPosterUrl(c.profile_path, "w342"),
    }));

  return {
    id: data.id,
    title: data.name || `Series #${id}`,
    overview: data.overview || "",
    posterUrl: getTmdbPosterUrl(data.poster_path),
    backdropUrl: getTmdbBackdropUrl(data.backdrop_path, "original"),
    logoUrl: getTmdbLogoUrl(pickLogoPath(data.images)),
    rating: Number((data.vote_average || 0).toFixed(1)),
    year: (data.first_air_date || "").slice(0, 4),
    genres: data.genres || [],
    seasons,
    cast,
    recommendations: (data.recommendations?.results || [])
      .slice(0, 14)
      .map((r) => mapTmdbItem(r, "tv")),
    originCountry: data.origin_country || [],
    reviews: mapReviews(data.reviews?.results),
  };
}

interface RawSeasonResponse {
  episodes?: {
    id: number;
    episode_number: number;
    season_number: number;
    name?: string;
    overview?: string;
    still_path?: string | null;
    runtime?: number | null;
    air_date?: string;
  }[];
}

export async function getTvSeasonDetail(
  id: number,
  seasonNumber: number
): Promise<TvEpisode[]> {
  if (!Number.isFinite(id) || id <= 0) return [];
  const data = await fetchTmdb<RawSeasonResponse>(
    `/tv/${id}/season/${seasonNumber}`
  );
  if (!data?.episodes) return [];

  return data.episodes.map((ep) => ({
    id: ep.id,
    episodeNumber: ep.episode_number,
    seasonNumber: ep.season_number,
    name: ep.name || `Episode ${ep.episode_number}`,
    overview: ep.overview || "",
    stillUrl: getTmdbBackdropUrl(ep.still_path, "w780"),
    runtime: ep.runtime ?? null,
    airDate: ep.air_date || "",
  }));
}

export async function searchTmdbMulti(
  query: string,
  type: "all" | "movie" | "tv" = "all",
  page = 1
): Promise<MediaItem[]> {
  const endpoint =
    type === "movie"
      ? "/search/movie"
      : type === "tv"
      ? "/search/tv"
      : "/search/multi";

  const data = await fetchTmdb<RawTmdbListResponse>(
    endpoint,
    { query, page, include_adult: "false" },
    300
  );
  if (!data?.results) return [];

  return data.results
    .filter((r) =>
      type === "all"
        ? r.media_type === "movie" || r.media_type === "tv"
        : true
    )
    .map((r) =>
      mapTmdbItem(
        r,
        type === "tv" ? "tv" : r.media_type === "tv" ? "tv" : "movie"
      )
    );
}

export async function getTmdbGenres(
  mediaType: "movie" | "tv"
): Promise<{ id: number; name: string }[]> {
  const data = await fetchTmdb<{ genres?: { id: number; name: string }[] }>(
    `/genre/${mediaType}/list`,
    {},
    86400
  );
  if (data?.genres && data.genres.length > 0) {
    return data.genres;
  }
  const fallback = mediaType === "movie" ? MOVIE_GENRES : TV_GENRES;
  return Object.entries(fallback).map(([id, name]) => ({
    id: Number(id),
    name,
  }));
}

export async function getHeroLogoForItem(
  mediaType: "movie" | "tv",
  id: number
): Promise<string | null> {
  const data = await fetchTmdb<{ images?: RawTmdbImages }>(
    `/${mediaType}/${id}`,
    {
      append_to_response: "images",
      include_image_language: "en,null",
    }
  );
  return getTmdbLogoUrl(pickLogoPath(data?.images));
}

interface RawVideoItem {
  key?: string;
  site?: string;
  type?: string;
  official?: boolean;
}

export async function getTmdbTrailerKey(
  mediaType: "movie" | "tv",
  id: number
): Promise<string | null> {
  if (!Number.isFinite(id) || id <= 0) return null;
  const data = await fetchTmdb<{ results?: RawVideoItem[] }>(
    `/${mediaType}/${id}/videos`
  );
  const yt = (data?.results || []).filter(
    (v) => v.site === "YouTube" && Boolean(v.key)
  );
  if (yt.length === 0) return null;

  const officialTrailer = yt.find((v) => v.type === "Trailer" && v.official);
  const anyTrailer = yt.find((v) => v.type === "Trailer");
  const teaser = yt.find((v) => v.type === "Teaser");
  return (officialTrailer || anyTrailer || teaser || yt[0]).key || null;
}

interface RawPersonResponse {
  id: number;
  name?: string;
  biography?: string;
  birthday?: string | null;
  place_of_birth?: string | null;
  known_for_department?: string | null;
  profile_path?: string | null;
  combined_credits?: {
    cast?: (RawTmdbItem & { popularity?: number })[];
  };
}

export async function getPersonDetail(
  id: number
): Promise<PersonDetail | null> {
  if (!Number.isFinite(id) || id <= 0) return null;
  const data = await fetchTmdb<RawPersonResponse>(`/person/${id}`, {
    append_to_response: "combined_credits",
  });
  if (!data) return null;

  const seen = new Set<string>();
  const sortedCast = [...(data.combined_credits?.cast || [])]
    .filter((item) => item.media_type === "movie" || item.media_type === "tv")
    .sort((a, b) => (b.popularity || 0) - (a.popularity || 0));

  const credits: MediaItem[] = [];
  for (const raw of sortedCast) {
    const mapped = mapTmdbItem(
      raw,
      raw.media_type === "tv" ? "tv" : "movie"
    );
    if (!seen.has(mapped.key)) {
      seen.add(mapped.key);
      credits.push(mapped);
    }
    if (credits.length >= 24) break;
  }

  return {
    id: data.id,
    name: data.name || `Person #${id}`,
    biography: data.biography || "",
    birthday: data.birthday ?? null,
    placeOfBirth: data.place_of_birth ?? null,
    knownForDepartment: data.known_for_department ?? null,
    profileUrl: getTmdbPosterUrl(data.profile_path),
    credits,
  };
}

interface RawCollectionResponse {
  id: number;
  name?: string;
  overview?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  parts?: RawTmdbItem[];
}

export async function getCollectionDetail(
  collectionId: number
): Promise<CollectionDetail | null> {
  if (!Number.isFinite(collectionId) || collectionId <= 0) return null;
  const data = await fetchTmdb<RawCollectionResponse>(
    `/collection/${collectionId}`
  );
  if (!data) return null;

  const parts = (data.parts || [])
    .map((p) => mapTmdbItem(p, "movie"))
    .sort((a, b) => {
      if (!a.year && !b.year) return 0;
      if (!a.year) return 1;
      if (!b.year) return -1;
      return Number(a.year) - Number(b.year);
    });

  return {
    id: data.id,
    name: data.name || `Collection #${collectionId}`,
    overview: data.overview || "",
    posterUrl: getTmdbPosterUrl(data.poster_path),
    backdropUrl: getTmdbBackdropUrl(data.backdrop_path, "original"),
    parts,
  };
}

export async function getRecommendationsForTitle(
  mediaType: "movie" | "tv",
  id: number
): Promise<MediaItem[]> {
  if (!Number.isFinite(id) || id <= 0) return [];
  const data = await fetchTmdb<RawTmdbListResponse>(
    `/${mediaType}/${id}/recommendations`
  );
  if (!data?.results) return [];
  return data.results.slice(0, 16).map((r) => mapTmdbItem(r, mediaType));
}

function mapUpcomingItem(
  raw: RawTmdbItem,
  mediaType: "movie" | "tv"
): UpcomingMediaItem {
  const genreMap = mediaType === "movie" ? MOVIE_GENRES : TV_GENRES;
  const genres = (raw.genre_ids || [])
    .map((id) => genreMap[id])
    .filter((g): g is string => Boolean(g));
  const releaseDate = raw.release_date || raw.first_air_date || "";

  return {
    key: `${mediaType}:${raw.id}`,
    id: raw.id,
    mediaType,
    title: raw.title || raw.name || "Untitled",
    overview: raw.overview || "",
    posterUrl: getTmdbPosterUrl(raw.poster_path),
    backdropUrl: getTmdbBackdropUrl(raw.backdrop_path),
    releaseDate,
    rating: Number((raw.vote_average || 0).toFixed(1)),
    genres,
  };
}

export async function getUpcomingMovies(page = 1): Promise<UpcomingMediaItem[]> {
  const today = new Date().toISOString().slice(0, 10);
  const data = await fetchTmdb<RawTmdbListResponse>("/discover/movie", {
    page,
    include_adult: "false",
    sort_by: "popularity.desc",
    "primary_release_date.gte": today,
    with_release_type: "2|3",
  });
  if (!data?.results) return [];
  return data.results
    .map((r) => mapUpcomingItem(r, "movie"))
    .filter((item) => Boolean(item.releaseDate) && item.releaseDate >= today)
    .sort((a, b) => a.releaseDate.localeCompare(b.releaseDate));
}

export async function getUpcomingTv(page = 1): Promise<UpcomingMediaItem[]> {
  const data = await fetchTmdb<RawTmdbListResponse>("/tv/on_the_air", {
    page,
  });
  if (!data?.results) return [];
  return data.results
    .map((r) => mapUpcomingItem(r, "tv"))
    .sort((a, b) => a.releaseDate.localeCompare(b.releaseDate));
}

export async function getTmdbImdbId(
  mediaType: "movie" | "tv",
  id: number
): Promise<string | null> {
  const data = await fetchTmdb<{ imdb_id?: string | null }>(
    `/${mediaType}/${id}/external_ids`,
    {},
    86400
  );
  const imdbId = data?.imdb_id?.trim();
  if (!imdbId || !/^tt\d+$/.test(imdbId)) return null;
  return imdbId;
}
