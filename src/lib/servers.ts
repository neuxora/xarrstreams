import {
  buildVidRiftUrl,
  type VidRiftOptions,
  type VidRiftTarget,
} from "@/lib/vidrift";
import type { MediaType } from "@/types/media";

export const VIDY_ORIGIN = "https://www.vidy.st";
export const VIDY_ORIGINS = new Set([
  "https://www.vidy.st",
  "https://vidy.st",
]);

export type PlayerServerId = "vidrift" | "vidy" | "vidnest";

export interface PlayerServerConfig {
  id: PlayerServerId;
  label: string;
  supportsSandbox: boolean;
  supportsAnime: boolean;
}

const SERVERS: PlayerServerConfig[] = [
  {
    id: "vidrift",
    label: "VidRift (Default)",
    supportsSandbox: false,
    supportsAnime: true,
  },
  {
    id: "vidy",
    label: "Vidy",
    supportsSandbox: true,
    supportsAnime: true,
  },
  {
    id: "vidnest",
    label: "VidNest",
    supportsSandbox: true,
    supportsAnime: true,
  },
];

export function getAvailableServers(
  mediaType: MediaType
): PlayerServerConfig[] {
  if (mediaType === "anime") {
    return SERVERS.filter((server) => server.supportsAnime);
  }
  return SERVERS;
}

export interface ServerEmbedOptions extends VidRiftOptions {
  startAt?: number;
  malId?: number | null;
}

export function buildServerEmbedUrl(
  serverId: PlayerServerId,
  target: VidRiftTarget,
  opts: ServerEmbedOptions = {}
): string {
  if (serverId === "vidrift") {
    return buildVidRiftUrl(target, opts);
  }

  if (serverId === "vidy") {
    const query = new URLSearchParams({
      color: (opts.brandColor || "E11D48").replace("#", ""),
      autoplay: "false",
      nextEpisode: "true",
      episodeSelector: "true",
    });
    if (opts.startAt && opts.startAt > 5) {
      query.set("progress", String(Math.floor(opts.startAt)));
    }
    const qs = query.toString();

    if (target.mediaType === "movie") {
      return `${VIDY_ORIGIN}/movie/${target.id}?${qs}`;
    }
    if (target.mediaType === "tv") {
      return `${VIDY_ORIGIN}/tv/${target.id}/${target.season}/${target.episode}?${qs}`;
    }
    return `${VIDY_ORIGIN}/anime/${target.id}/${target.episode}?${qs}`;
  }

  // vidnest.fun (movie, tv, anime)
  if (target.mediaType === "movie") {
    return `https://vidnest.fun/movie/${target.id}`;
  }
  if (target.mediaType === "tv") {
    return `https://vidnest.fun/tv/${target.id}/${target.season}/${target.episode}`;
  }
  return `https://vidnest.fun/anime/${target.id}/${target.episode}/${opts.dub ? "dub" : "sub"}`;
}
