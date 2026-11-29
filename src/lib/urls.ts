import type { MediaType } from "@/types/media";

interface WatchTarget {
  mediaType: MediaType;
  id: number;
  season?: number;
  episode?: number;
}

/** Builds the canonical player route for movies, TV episodes, and anime episodes. */
export function buildWatchHref({
  mediaType,
  id,
  season,
  episode,
}: WatchTarget): string {
  if (mediaType === "movie") return `/watch/movie/${id}`;
  if (mediaType === "tv") {
    return `/watch/tv/${id}/${season || 1}/${episode || 1}`;
  }
  return `/watch/anime/${id}/${episode || 1}`;
}
