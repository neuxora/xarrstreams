export type MediaType = "movie" | "tv" | "anime";

export interface MediaItem {
  key: string; // e.g. "movie:438631", "tv:1399", "anime:16498"
  id: number;
  mediaType: MediaType;
  title: string;
  overview: string;
  posterUrl: string | null;
  backdropUrl: string | null;
  logoUrl?: string | null;
  rating: number;
  year: string;
  genres: string[];
  badge?: "New episode" | "New release" | "New series" | "4K HDR" | "SUB & DUB";
  episodeCount?: number | null;
  nextAiringEpisode?: {
    airingAt: number;
    timeUntilAiring: number;
    episode: number;
  } | null;
  studio?: string | null;
  format?: string | null;
}

export interface CastMember {
  id: number;
  name: string;
  character: string;
  profileUrl: string | null;
}

export interface CollectionSummary {
  id: number;
  name: string;
  posterUrl: string | null;
  backdropUrl: string | null;
}

export interface CollectionDetail {
  id: number;
  name: string;
  overview: string;
  posterUrl: string | null;
  backdropUrl: string | null;
  parts: MediaItem[];
}

export interface MediaReview {
  id: string;
  author: string;
  username: string;
  avatarUrl: string | null;
  rating: number | null;
  content: string;
  createdAt: string;
  url: string;
}

export interface MovieDetail {
  id: number;
  title: string;
  overview: string;
  posterUrl: string | null;
  backdropUrl: string | null;
  logoUrl: string | null;
  rating: number;
  year: string;
  runtime: number | null;
  genres: { id: number; name: string }[];
  cast: CastMember[];
  recommendations: MediaItem[];
  originCountry: string[];
  collection: CollectionSummary | null;
  reviews: MediaReview[];
}

export interface TvSeasonSummary {
  id: number;
  name: string;
  seasonNumber: number;
  episodeCount: number;
  posterUrl: string | null;
  airDate: string;
}

export interface TvEpisode {
  id: number;
  episodeNumber: number;
  seasonNumber: number;
  name: string;
  overview: string;
  stillUrl: string | null;
  runtime: number | null;
  airDate: string;
}

export interface TvDetail {
  id: number;
  title: string;
  overview: string;
  posterUrl: string | null;
  backdropUrl: string | null;
  logoUrl: string | null;
  rating: number;
  year: string;
  genres: { id: number; name: string }[];
  seasons: TvSeasonSummary[];
  cast: CastMember[];
  recommendations: MediaItem[];
  originCountry: string[];
  reviews: MediaReview[];
}

export interface AnimeRelation {
  id: number;
  relationType: "PREQUEL" | "SEQUEL" | "SIDE_STORY" | "PARENT" | "ALTERNATIVE";
  title: string;
  format: string | null;
  episodes: number | null;
  seasonYear: number | null;
  coverUrl: string | null;
}

export interface AnimeDetail {
  id: number;
  idMal: number | null;
  title: string;
  romajiTitle: string | null;
  nativeTitle: string | null;
  overview: string;
  format: string | null;
  status: string | null;
  episodes: number | null;
  availableEpisodes: number;
  duration: number | null;
  season: string | null;
  seasonYear: number | null;
  rating: number;
  genres: string[];
  posterUrl: string | null;
  backdropUrl: string | null;
  studio: string | null;
  nextAiringEpisode: {
    airingAt: number;
    timeUntilAiring: number;
    episode: number;
  } | null;
  relations: AnimeRelation[];
  recommendations: MediaItem[];
}

export interface AiringScheduleItem {
  id: number;
  idMal: number | null;
  episode: number;
  airingAt: number;
  title: string;
  posterUrl: string | null;
  bannerUrl: string | null;
  rating: number;
  popularity: number;
}

export interface MyListItem {
  key: string;
  id: number;
  mediaType: MediaType;
  title: string;
  posterPath: string | null;
  rating: number;
  year: string;
  genres?: string[];
  addedAt: number;
}

export interface CustomPlaylist {
  id: string;
  name: string;
  description: string;
  items: MyListItem[];
  createdAt: number;
  updatedAt: number;
}

export interface WatchProgressItem {
  key: string;
  id: number;
  malId?: number;
  mediaType: MediaType;
  title: string;
  backdropPath: string | null;
  season?: number;
  episode?: number;
  currentTime: number;
  duration: number;
  updatedAt: number;
}

export type AppLocale = "id" | "en";

export interface UserSettings {
  ambientGlow: boolean;
  autoplay: boolean;
  defaultSub: string;
  locale: AppLocale;
}

export interface VidRiftProgressEvent {
  type: "vidrift:progress";
  currentTime: number;
  duration: number;
  tmdbId?: number;
  season?: number;
  episode?: number;
  anilist?: {
    id: number;
    mal?: number;
    episode: number;
  };
}

export interface VidRiftEpisodeEvent {
  type: "vidrift:episode";
  tmdbId?: number;
  season?: number;
  episode?: number;
  anilist?: {
    id: number;
    mal?: number;
    episode: number;
  };
}

export interface VidRiftEndedEvent {
  type: "vidrift:ended";
  tmdbId?: number;
  season?: number;
  episode?: number;
  anilist?: {
    id: number;
    mal?: number;
    episode: number;
  };
}

export interface VidRiftPausedEvent {
  type: "vidrift:paused" | "vidrift:unpaused";
  currentTime?: number;
  duration?: number;
}

export interface VidRiftWontPlayEvent {
  type: "vidrift:wont-play";
  reason?: string;
}

export interface VidRiftFullscreenEvent {
  type: "vidrift:fullscreen";
  on: boolean;
}

/** Jawaban untuk `vidrift:get-state`. */
export interface VidRiftStateEvent {
  type: "vidrift:state";
  paused: boolean;
  currentTime: number;
  duration?: number;
  season?: number | null;
  episode?: number | null;
  anilist?: { id: number; mal?: number; episode: number } | null;
  subtitle?: string;
}

export interface VidRiftCommandErrorEvent {
  type: "vidrift:command-error";
  command?: string;
  reason?: string;
}

export type VidRiftMessage =
  | VidRiftStateEvent
  | VidRiftCommandErrorEvent
  | VidRiftProgressEvent
  | VidRiftEpisodeEvent
  | VidRiftEndedEvent
  | VidRiftPausedEvent
  | VidRiftWontPlayEvent
  | VidRiftFullscreenEvent;

export interface PersonDetail {
  id: number;
  name: string;
  biography: string;
  birthday: string | null;
  placeOfBirth: string | null;
  knownForDepartment: string | null;
  profileUrl: string | null;
  credits: MediaItem[];
}

export interface WatchDiaryEntry {
  key: string;
  id: number;
  mediaType: MediaType;
  title: string;
  posterPath: string | null;
  year: string;
  rating: number;
  note: string;
  watchedAt: number;
  updatedAt: number;
}

export interface UpcomingMediaItem {
  key: string;
  id: number;
  mediaType: "movie" | "tv";
  title: string;
  overview: string;
  posterUrl: string | null;
  backdropUrl: string | null;
  releaseDate: string;
  rating: number;
  genres: string[];
}
