export const VIDRIFT_ORIGIN = "https://embed.vidrift.net";

export interface VidRiftOptions {
  title?: string;
  brand?: string;
  brandLogo?: string;
  brandColor?: string;
  watermark?: boolean;
  sub?: string;
  fsParent?: boolean;
  exit?: boolean;
  dub?: boolean;
  download?: boolean;
  isMovie?: boolean;
}

export type VidRiftTarget =
  | { mediaType: "movie"; id: number }
  | { mediaType: "tv"; id: number; season: number; episode: number }
  | { mediaType: "anime"; id: number; episode: number; isMovie?: boolean };

export function buildVidRiftUrl(
  params: VidRiftTarget,
  opts: VidRiftOptions = {}
): string {
  const path =
    params.mediaType === "movie"
      ? `/embed/movie/${params.id}`
      : params.mediaType === "tv"
      ? `/embed/tv/${params.id}/${params.season}/${params.episode}`
      : params.isMovie
      ? `/embed/anilist/${params.id}`
      : `/embed/anilist/${params.id}/${params.episode}`;

  const query = new URLSearchParams();
  if (opts.title) query.set("title", opts.title);
  if (opts.brand) query.set("brand", opts.brand.slice(0, 28));
  if (opts.brandLogo) query.set("brandLogo", opts.brandLogo);
  if (opts.brandColor) query.set("brandColor", opts.brandColor.replace("#", ""));
  if (opts.watermark) query.set("watermark", "1");
  if (opts.sub) query.set("sub", opts.sub);
  if (opts.fsParent) query.set("fs", "parent");
  if (opts.exit) query.set("exit", "1");
  if (opts.dub && params.mediaType === "anime") query.set("dub", "1");
  if (opts.download) query.set("download", "1");

  const qs = query.toString();
  return `${VIDRIFT_ORIGIN}${path}${qs ? `?${qs}` : ""}`;
}
