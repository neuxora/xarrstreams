import type { MediaType } from "@/types/media";

export const VIDRIFT_ORIGIN = "https://embed.vidrift.net";
export const BINGEAPI_ORIGIN = "https://bingeapi.st";
export const BINGEAPI_ORIGINS = new Set([
  "https://bingeapi.st",
  "https://bingeapi.com",
]);
export const VIDLY_ORIGIN = "https://vidly.pro";
export const EMBED_1337_ORIGIN = "https://1337embed.wtf";
export const ANIKOTO_MEGAPLAY_ORIGIN = "https://megaplay.buzz";
export const ANIKOTO_VIDTUBE_ORIGIN = "https://vidtube.site";

export type PlayerServerId =
  | "vidrift"
  | "bingeapi"
  | "vidly"
  | "embed1337"
  | "anikoto_megaplay"
  | "anikoto_vidtube";

export interface PlayerServerConfig {
  id: PlayerServerId;
  label: string;
  supportsSandbox: boolean;
  supportsAnime: boolean;
  isAsyncResolved?: boolean;
}

export function isAnikotoServer(serverId: PlayerServerId): boolean {
  return serverId === "anikoto_megaplay" || serverId === "anikoto_vidtube";
}

const STANDARD_SERVERS: PlayerServerConfig[] = [
  {
    id: "vidrift",
    label: "XarrStreams 1",
    supportsSandbox: false,
    supportsAnime: true,
  },
  {
    id: "bingeapi",
    label: "XarrStreams 2",
    supportsSandbox: true,
    supportsAnime: false,
  },
  {
    id: "vidly",
    label: "XarrStreams 3",
    supportsSandbox: true,
    supportsAnime: true,
  },
  {
    id: "embed1337",
    label: "XarrStreams 4",
    supportsSandbox: true,
    supportsAnime: true,
  },
];

const ANIME_SERVERS: PlayerServerConfig[] = [
  {
    id: "vidly",
    label: "XarrStreams 1",
    supportsSandbox: true,
    supportsAnime: true,
  },
  {
    id: "vidrift",
    label: "XarrStreams 2",
    supportsSandbox: false,
    supportsAnime: true,
  },
  {
    id: "embed1337",
    label: "XarrStreams 3",
    supportsSandbox: true,
    supportsAnime: true,
  },
  {
    id: "anikoto_megaplay",
    label: "XarrStreams 4",
    supportsSandbox: true,
    supportsAnime: true,
    isAsyncResolved: true,
  },
  {
    id: "anikoto_vidtube",
    label: "XarrStreams 5",
    supportsSandbox: true,
    supportsAnime: true,
    isAsyncResolved: true,
  },
];

export function getDefaultServerId(mediaType: MediaType): PlayerServerId {
  return mediaType === "anime" ? "vidly" : "vidrift";
}

export function getAvailableServers(
  mediaType: MediaType
): PlayerServerConfig[] {
  return mediaType === "anime" ? ANIME_SERVERS : STANDARD_SERVERS;
}

export type ServerTarget =
  | { mediaType: "movie"; id: number }
  | { mediaType: "tv"; id: number; season: number; episode: number }
  | { mediaType: "anime"; id: number; episode: number; isMovie?: boolean };

export interface ServerEmbedOptions {
  title?: string;
  brand?: string;
  brandColor?: string;
  autoplay?: boolean;
  dub?: boolean;
  sub?: string;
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

  if (isAnikotoServer(effectiveServer)) {
    return "";
  }

  if (effectiveServer === "vidrift") {
    const query = new URLSearchParams({
      brand: (opts.brand || "XarrStreams").slice(0, 28),
      brandColor: colorHex,
      fs: "parent",
    });
    if (opts.title) {
      query.set("title", opts.title);
    }
    if (opts.sub) {
      query.set("sub", opts.sub);
    }
    if (opts.dub && target.mediaType === "anime") {
      query.set("dub", "1");
    }
    const qs = query.toString();

    if (target.mediaType === "movie") {
      return `${VIDRIFT_ORIGIN}/embed/movie/${target.id}?${qs}`;
    }
    if (target.mediaType === "tv") {
      return `${VIDRIFT_ORIGIN}/embed/tv/${target.id}/${target.season}/${target.episode}?${qs}`;
    }
    return `${VIDRIFT_ORIGIN}/embed/anilist/${target.id}/${target.episode}?${qs}`;
  }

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
