import type { MediaType } from "@/types/media";

export const BINGEAPI_ORIGIN = "https://bingeapi.st";
export const BINGEAPI_ORIGINS = new Set([
  "https://bingeapi.st",
  "https://bingeapi.com",
]);
export const VIDLY_ORIGIN = "https://vidly.pro";
export const EMBED_1337_ORIGIN = "https://1337embed.wtf";

export type PlayerServerId = "bingeapi" | "vidly" | "embed1337";

export interface PlayerServerConfig {
  id: PlayerServerId;
  label: string;
  supportsSandbox: boolean;
  supportsAnime: boolean;
}

const SERVERS: PlayerServerConfig[] = [
  {
    id: "bingeapi",
    label: "BingeAPI",
    supportsSandbox: true,
    supportsAnime: false,
  },
  {
    id: "vidly",
    label: "Vidly",
    supportsSandbox: true,
    supportsAnime: true,
  },
  {
    id: "embed1337",
    label: "1337Embed",
    supportsSandbox: true,
    supportsAnime: true,
  },
];

export function getDefaultServerId(mediaType: MediaType): PlayerServerId {
  return mediaType === "anime" ? "vidly" : "bingeapi";
}

export function getAvailableServers(
  mediaType: MediaType
): PlayerServerConfig[] {
  if (mediaType === "anime") {
    return SERVERS.filter((server) => server.supportsAnime);
  }
  return SERVERS;
}

export type ServerTarget =
  | { mediaType: "movie"; id: number }
  | { mediaType: "tv"; id: number; season: number; episode: number }
  | { mediaType: "anime"; id: number; episode: number; isMovie?: boolean };

export interface ServerEmbedOptions {
  brand?: string;
  brandColor?: string;
  autoplay?: boolean;
  dub?: boolean;
  startAt?: number;
  malId?: number | null;
}

export function buildServerEmbedUrl(
  serverId: PlayerServerId,
  target: ServerTarget,
  opts: ServerEmbedOptions = {}
): string {
  const colorHex = (opts.brandColor || "E11D48").replace("#", "");
  const autoplayEnabled = opts.autoplay !== false;
  const effectiveServer: PlayerServerId =
    serverId === "bingeapi" && target.mediaType === "anime"
      ? "vidly"
      : serverId;

  if (effectiveServer === "bingeapi") {
    const query = new URLSearchParams({
      autoplay: autoplayEnabled ? "1" : "0",
      color: colorHex,
    });
    const qs = query.toString();

    if (target.mediaType === "movie") {
      return `${BINGEAPI_ORIGIN}/embed/movie/${target.id}?${qs}`;
    }
    if (target.mediaType === "tv") {
      return `${BINGEAPI_ORIGIN}/embed/tv/${target.id}/${target.season}/${target.episode}?${qs}`;
    }
  }

  if (effectiveServer === "vidly") {
    const query = new URLSearchParams({
      color: colorHex,
      autoplay: autoplayEnabled ? "true" : "false",
      nextEpisode: "true",
      episodeSelector: "true",
    });
    if (opts.startAt && opts.startAt > 5) {
      query.set("progress", String(Math.floor(opts.startAt)));
    }
    const qs = query.toString();

    if (target.mediaType === "movie") {
      return `${VIDLY_ORIGIN}/movie/${target.id}?${qs}`;
    }
    if (target.mediaType === "tv") {
      return `${VIDLY_ORIGIN}/tv/${target.id}/${target.season}/${target.episode}?${qs}`;
    }
    return `${VIDLY_ORIGIN}/anime/${target.id}/${target.episode}/${opts.dub ? "dub" : "sub"}?${qs}`;
  }

  // 1337embed.wtf
  const query = new URLSearchParams({
    color: colorHex,
    autoplay: autoplayEnabled ? "1" : "0",
    audio: opts.dub ? "dub" : "sub",
    wm: (opts.brand || "XarrStreams").slice(0, 40),
  });
  if (opts.startAt && opts.startAt > 5) {
    query.set("t", String(Math.floor(opts.startAt)));
  }
  const qs = query.toString();

  if (target.mediaType === "movie") {
    return `${EMBED_1337_ORIGIN}/embed/movie/${target.id}?${qs}`;
  }
  if (target.mediaType === "tv") {
    return `${EMBED_1337_ORIGIN}/embed/series/${target.id}/${target.season}/${target.episode}?${qs}`;
  }
  return `${EMBED_1337_ORIGIN}/embed/anime/${target.id}/${target.episode}?${qs}`;
}
