export const STREAMRIP_BASE = "https://streamrip.fun";

export type StreamripTarget =
  | { mediaType: "movie"; id: number }
  | { mediaType: "tv"; id: number; season: number; episode: number }
  | { mediaType: "anime"; id: number; episode: number };

export function buildStreamripUrl(params: StreamripTarget): string {
  if (params.mediaType === "movie") {
    return `${STREAMRIP_BASE}/movie/${params.id}`;
  }
  if (params.mediaType === "tv") {
    return `${STREAMRIP_BASE}/tv/${params.id}/${params.season}/${params.episode}`;
  }
  return `${STREAMRIP_BASE}/anime/${params.id}/${params.episode}`;
}
