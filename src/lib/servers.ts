import {
  buildVidRiftUrl,
  type VidRiftOptions,
  type VidRiftTarget,
} from "@/lib/vidrift";
import type { MediaType } from "@/types/media";

export type PlayerServerId = "vidrift" | "vidlink" | "vidsrc";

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
    id: "vidsrc",
    label: "VidSrc",
    supportsSandbox: true,
    supportsAnime: false,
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

export function buildServerEmbedUrl(
  serverId: PlayerServerId,
  target: VidRiftTarget,
  opts: VidRiftOptions = {}
): string {
  if (serverId === "vidrift") {
    return buildVidRiftUrl(target, opts);
  }

  if (serverId === "vidlink") {
    if (target.mediaType === "movie") {
      return `https://vidlink.pro/movie/${target.id}?primaryColor=E11D48&autoplay=false`;
    }
    if (target.mediaType === "tv") {
      return `https://vidlink.pro/tv/${target.id}/${target.season}/${target.episode}?primaryColor=E11D48&autoplay=false`;
    }
    return `https://vidlink.pro/anime/${target.id}/${target.episode}/${opts.dub ? "dub" : "sub"}`;
  }

  // vidsrc.to (movie & tv)
  if (target.mediaType === "movie") {
    return `https://vidsrc.to/embed/movie/${target.id}`;
  }
  if (target.mediaType === "tv") {
    return `https://vidsrc.to/embed/tv/${target.id}/${target.season}/${target.episode}`;
  }

  return buildVidRiftUrl(target, opts);
}
