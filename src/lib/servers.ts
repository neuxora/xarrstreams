import {
  buildVidRiftUrl,
  type VidRiftOptions,
  type VidRiftTarget,
} from "@/lib/vidrift";
import type { MediaType } from "@/types/media";

export const VIDLINK_ORIGIN = "https://vidlink.pro";

export type PlayerServerId = "vidlink" | "vidnest" | "vidrift";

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
    id: "vidlink",
    label: "VidLink",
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

  if (serverId === "vidlink") {
    const query = new URLSearchParams({
      primaryColor: (opts.brandColor || "E11D48").replace("#", ""),
      secondaryColor: "1E1E24",
      icons: "vid",
      autoplay: "false",
      nextbutton: "true",
    });
    if (opts.startAt && opts.startAt > 5) {
      query.set("startAt", String(Math.floor(opts.startAt)));
    }
    const qs = query.toString();

    if (target.mediaType === "movie") {
      return `${VIDLINK_ORIGIN}/movie/${target.id}?${qs}`;
    }
    if (target.mediaType === "tv") {
      return `${VIDLINK_ORIGIN}/tv/${target.id}/${target.season}/${target.episode}?${qs}`;
    }
    const animeId = opts.malId || target.id;
    return `${VIDLINK_ORIGIN}/anime/${animeId}/${target.episode}/${opts.dub ? "dub" : "sub"}?${qs}`;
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
