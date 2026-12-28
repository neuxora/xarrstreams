"use client";

import * as React from "react";
import Link from "next/link";
import {
  Bookmark,
  Check,
  Download,
  Film,
  Loader2,
  Play,
  Star,
  User,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { getWatchHref } from "@/components/layout/CommandSearch";
import { useI18n } from "@/components/layout/LanguageProvider";
import {
  isInMyList,
  STORAGE_SYNC_EVENT,
  toggleMyListItem,
} from "@/lib/storage";
import type { PreviewDetailResponse } from "@/app/api/preview/route";
import type { MediaItem } from "@/types/media";

interface QuickPreviewSheetProps {
  item: MediaItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const previewCache = new Map<string, PreviewDetailResponse>();

export function QuickPreviewSheet({
  item,
  open,
  onOpenChange,
}: QuickPreviewSheetProps) {
  const { locale, t } = useI18n();
  const [activeItem, setActiveItem] = React.useState<MediaItem | null>(item);
  const [inList, setInList] = React.useState(false);
  const [detail, setDetail] = React.useState<PreviewDetailResponse | null>(null);
  const [loadingDetail, setLoadingDetail] = React.useState(false);
  const [trailerVisible, setTrailerVisible] = React.useState(true);
  const [muted, setMuted] = React.useState(true);

  React.useEffect(() => {
    setActiveItem(item);
  }, [item]);

  React.useEffect(() => {
    if (!activeItem) return;
    const sync = () => setInList(isInMyList(activeItem.key));
    sync();
    window.addEventListener(STORAGE_SYNC_EVENT, sync);
    return () => window.removeEventListener(STORAGE_SYNC_EVENT, sync);
  }, [activeItem]);

  React.useEffect(() => {
    if (!open || !activeItem) return;
    setTrailerVisible(true);
    setMuted(true);

    const cacheKey = `${activeItem.mediaType}:${activeItem.id}`;
    const cached = previewCache.get(cacheKey);
    if (cached) {
      setDetail(cached);
      setLoadingDetail(false);
      return;
    }

    const controller = new AbortController();
    setDetail(null);
    setLoadingDetail(true);

    fetch(
      `/api/preview?type=${encodeURIComponent(activeItem.mediaType)}&id=${activeItem.id}`,
      { signal: controller.signal }
    )
      .then((res) => (res.ok ? (res.json() as Promise<PreviewDetailResponse>) : null))
      .then((data) => {
        if (controller.signal.aborted) return;
        if (data) {
          previewCache.set(cacheKey, data);
          setDetail(data);
        }
        setLoadingDetail(false);
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setLoadingDetail(false);
        }
      });

    return () => controller.abort();
  }, [open, activeItem]);

  if (!activeItem) return null;

  const watchHref = getWatchHref(activeItem);
  const youtubeKey = detail?.youtubeKey ?? null;
  const showYoutube = Boolean(youtubeKey && trailerVisible);
  const resolvedOverview = (
    detail?.overview ||
    activeItem.overview ||
    t.preview.fallbackSynopsis
  )
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1");
  const resolvedGenres =
    detail && detail.genres.length > 0 ? detail.genres : activeItem.genres;
  const resolvedStudio = detail?.studio || activeItem.studio;

  const handleToggleList = () => {
    const res = toggleMyListItem({
      key: activeItem.key,
      id: activeItem.id,
      mediaType: activeItem.mediaType,
      title: activeItem.title,
      posterPath: activeItem.posterUrl,
      rating: activeItem.rating,
      year: activeItem.year,
      genres: resolvedGenres,
    });
    setInList(res.added);
    toast.success(
      res.added
        ? `Added "${activeItem.title}" to My List`
        : `Removed "${activeItem.title}" from My List`
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90dvh] max-w-3xl flex-col gap-0 overflow-y-auto overflow-x-hidden rounded-3xl p-0">
        {/* Netflix-style 16:9 Hero with Auto-play Muted YouTube Trailer */}
        <div className="relative aspect-[16/9] w-full shrink-0 overflow-hidden bg-[#07080B]">
          {showYoutube ? (
            <iframe
              key={`${youtubeKey}:${muted ? "m" : "u"}`}
              src={`https://www.youtube-nocookie.com/embed/${youtubeKey}?autoplay=1&mute=${muted ? "1" : "0"}&controls=0&rel=0&modestbranding=1&iv_load_policy=3&disablekb=1&loop=1&playlist=${youtubeKey}&playsinline=1`}
              title={`${activeItem.title} trailer`}
              allow="autoplay; encrypted-media; picture-in-picture"
              className="pointer-events-none h-full w-full scale-[1.35] border-0 object-cover"
            />
          ) : activeItem.backdropUrl || activeItem.posterUrl ? (
            <img
              src={activeItem.backdropUrl || activeItem.posterUrl || ""}
              alt={activeItem.title}
              className="h-full w-full object-cover object-center"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center">
              <Film className="h-12 w-12 text-[#A1A1AA]" strokeWidth={1.5} />
            </div>
          )}

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090C14] via-[#090C14]/35 to-black/25"
          />

          {/* Trailer Controls (Mute/Unmute & Close Trailer) */}
          {showYoutube && (
            <div className="absolute bottom-5 right-5 z-20 flex items-center gap-2">
              <button
                type="button"
                onClick={() => setMuted((prev) => !prev)}
                aria-label={muted ? "Unmute trailer" : "Mute trailer"}
                className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-white/25 bg-black/65 text-white backdrop-blur-md transition-colors hover:bg-black/85"
              >
                {muted ? (
                  <VolumeX className="h-4 w-4" />
                ) : (
                  <Volume2 className="h-4 w-4" />
                )}
              </button>
              <button
                type="button"
                onClick={() => setTrailerVisible(false)}
                aria-label="Stop trailer"
                title={locale === "id" ? "Tutup trailer" : "Stop trailer"}
                className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-white/25 bg-black/65 text-white backdrop-blur-md transition-colors hover:bg-black/85"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* Hero Bottom Title & Action Overlay */}
          <div className="absolute inset-x-0 bottom-0 z-10 space-y-3 px-6 pb-5 pr-28">
            <DialogTitle className="font-display text-2xl font-bold leading-tight text-white drop-shadow-lg sm:text-3xl">
              {activeItem.title}
            </DialogTitle>

            <div className="flex flex-wrap items-center gap-2">
              <Button asChild size="default" className="px-5">
                <Link
                  href={watchHref}
                  prefetch={false}
                  onClick={() => onOpenChange(false)}
                >
                  <Play className="h-4 w-4 fill-current" strokeWidth={1.75} />
                  {t.preview.playNow}
                </Link>
              </Button>

              <Button asChild variant="secondary">
                <Link
                  href={`${watchHref}?download=1`}
                  prefetch={false}
                  onClick={() => onOpenChange(false)}
                >
                  <Download className="h-4 w-4" strokeWidth={1.75} />
                  {t.preview.download}
                </Link>
              </Button>

              <Button
                type="button"
                variant="glass"
                size="icon"
                onClick={handleToggleList}
                aria-label={inList ? "Remove from My List" : "Add to My List"}
              >
                {inList ? (
                  <Check className="h-4 w-4 text-[#10B981]" strokeWidth={2} />
                ) : (
                  <Bookmark className="h-4 w-4" strokeWidth={1.75} />
                )}
              </Button>

              {youtubeKey && !trailerVisible && (
                <Button
                  type="button"
                  variant="glass"
                  size="sm"
                  onClick={() => setTrailerVisible(true)}
                >
                  <Play className="h-3.5 w-3.5" />
                  Trailer
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* Netflix 2-Column Info Section */}
        <div className="shrink-0 space-y-6 px-6 pb-6 pt-5">
          <div className="grid gap-5 md:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#D4D4D8] tabular-nums">
                <Badge variant="warm" className="uppercase text-[10px]">
                  {activeItem.mediaType}
                </Badge>
                {activeItem.mediaType === "anime" ? (
                  <Badge variant="default" className="text-[10px]">
                    SUB &amp; DUB
                  </Badge>
                ) : (
                  <Badge variant="default" className="text-[10px]">
                    4K HDR
                  </Badge>
                )}
                {activeItem.rating > 0 && (
                  <span className="inline-flex items-center gap-1 font-semibold text-[#FACC15]">
                    <Star className="h-3.5 w-3.5 fill-[#FACC15]" />
                    {activeItem.rating}
                  </span>
                )}
                {activeItem.year && <span>{activeItem.year}</span>}
                {detail?.runtimeLabel && (
                  <span className="text-[#A1A1AA]">· {detail.runtimeLabel}</span>
                )}
              </div>

              <DialogDescription className="text-sm leading-relaxed text-[#E4E4E7]">
                {resolvedOverview}
              </DialogDescription>
            </div>

            <div className="space-y-2.5 text-xs leading-relaxed">
              {detail && detail.cast.length > 0 && (
                <p className="text-[#A1A1AA]">
                  <span className="text-[#71717A]">
                    {locale === "id" ? "Pemeran: " : "Cast: "}
                  </span>
                  <span className="text-[#E4E4E7]">
                    {detail.cast
                      .slice(0, 4)
                      .map((c) => c.name)
                      .join(", ")}
                  </span>
                </p>
              )}

              {resolvedGenres.length > 0 && (
                <p className="text-[#A1A1AA]">
                  <span className="text-[#71717A]">Genre: </span>
                  <span className="text-[#E4E4E7]">
                    {resolvedGenres.slice(0, 5).join(", ")}
                  </span>
                </p>
              )}

              {resolvedStudio && (
                <p className="text-[#A1A1AA]">
                  <span className="text-[#71717A]">
                    {t.preview.studioLabel}:{" "}
                  </span>
                  <span className="text-[#E4E4E7]">{resolvedStudio}</span>
                </p>
              )}
            </div>
          </div>

          {loadingDetail && (
            <div className="flex items-center gap-2 py-2 text-xs text-[#A1A1AA]">
              <Loader2 className="h-4 w-4 animate-spin text-[#E11D48]" />
              <span>
                {locale === "id"
                  ? "Memuat pemeran, episode, dan rekomendasi..."
                  : "Loading cast, episodes, and recommendations..."}
              </span>
            </div>
          )}

          {/* Cast with Photos */}
          {detail && detail.cast.length > 0 && (
            <div className="space-y-2.5 border-t border-white/[0.08] pt-5">
              <h3 className="font-display text-sm font-semibold text-[#FAFAFA]">
                {locale === "id" ? "Pemeran" : "Cast"}
              </h3>
              <div className="no-scrollbar flex gap-3 overflow-x-auto pb-1">
                {detail.cast.slice(0, 10).map((person) => (
                  <Link
                    key={person.id}
                    href={`/person/${person.id}`}
                    prefetch={false}
                    onClick={() => onOpenChange(false)}
                    className="group flex w-20 shrink-0 flex-col items-center gap-1.5 text-center"
                  >
                    <div className="h-16 w-16 overflow-hidden rounded-full border border-white/15 bg-[#18181B]">
                      {person.profileUrl ? (
                        <img
                          src={person.profileUrl}
                          alt={person.name}
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-[#71717A]">
                          <User className="h-6 w-6" />
                        </div>
                      )}
                    </div>
                    <p className="line-clamp-1 w-full text-[11px] font-medium text-[#FAFAFA]">
                      {person.name}
                    </p>
                    {person.character && (
                      <p className="line-clamp-1 w-full text-[10px] text-[#A1A1AA]">
                        {person.character}
                      </p>
                    )}
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Episodes List (TV & Anime) */}
          {detail && detail.episodes.length > 0 && (
            <div className="space-y-2.5 border-t border-white/[0.08] pt-5">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-sm font-semibold text-[#FAFAFA]">
                  {locale === "id" ? "Daftar Episode" : "Episodes"}
                </h3>
                <Link
                  href={watchHref}
                  prefetch={false}
                  onClick={() => onOpenChange(false)}
                  className="text-xs font-medium text-[#FDA4AF] hover:underline"
                >
                  {locale === "id" ? "Lihat semua" : "View all"}
                </Link>
              </div>
              <div className="space-y-2">
                {detail.episodes.slice(0, 6).map((ep) => {
                  const epHref =
                    activeItem.mediaType === "tv"
                      ? `/watch/tv/${activeItem.id}/${ep.seasonNumber ?? 1}/${ep.number}`
                      : `/watch/anime/${activeItem.id}/${ep.number}`;
                  return (
                    <Link
                      key={ep.number}
                      href={epHref}
                      prefetch={false}
                      onClick={() => onOpenChange(false)}
                      className="group flex items-center gap-3 rounded-xl border border-white/[0.08] bg-white/[0.03] p-2.5 transition-colors hover:border-white/20 hover:bg-white/[0.08]"
                    >
                      <span className="w-6 shrink-0 text-center font-mono text-xs font-semibold text-[#A1A1AA]">
                        {ep.number}
                      </span>
                      {ep.stillUrl ? (
                        <div className="relative h-14 w-24 shrink-0 overflow-hidden rounded-lg bg-[#18181B]">
                          <img
                            src={ep.stillUrl}
                            alt={ep.name}
                            loading="lazy"
                            className="h-full w-full object-cover"
                          />
                        </div>
                      ) : (
                        <div className="flex h-12 w-20 shrink-0 items-center justify-center rounded-lg bg-white/[0.05] text-[#A1A1AA]">
                          <Play className="h-4 w-4" />
                        </div>
                      )}
                      <div className="min-w-0 flex-1 pr-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="truncate text-xs font-semibold text-[#FAFAFA]">
                            {ep.name}
                          </p>
                          {ep.runtime && (
                            <span className="shrink-0 text-[11px] text-[#A1A1AA] tabular-nums">
                              {ep.runtime}m
                            </span>
                          )}
                        </div>
                        {ep.overview && (
                          <p className="mt-0.5 line-clamp-2 break-words text-[11px] text-[#A1A1AA]">
                            {ep.overview}
                          </p>
                        )}
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          )}

          {/* More Like This Grid */}
          {detail && detail.recommendations.length > 0 && (
            <div className="space-y-3 border-t border-white/[0.08] pt-5">
              <h3 className="font-display text-sm font-semibold text-[#FAFAFA]">
                {t.watch.moreLikeThis}
              </h3>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {detail.recommendations.slice(0, 6).map((rec) => (
                  <button
                    key={rec.key}
                    type="button"
                    onClick={() => setActiveItem(rec)}
                    className="group flex flex-col overflow-hidden rounded-xl border border-white/[0.08] bg-white/[0.04] text-left transition-all hover:border-white/25 hover:bg-white/[0.08] cursor-pointer"
                  >
                    <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#18181B]">
                      {(rec.backdropUrl || rec.posterUrl) && (
                        <img
                          src={rec.backdropUrl || rec.posterUrl || ""}
                          alt={rec.title}
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      )}
                      {rec.rating > 0 && (
                        <span className="absolute right-1.5 top-1.5 inline-flex items-center gap-0.5 rounded-full bg-black/75 px-1.5 py-0.5 text-[10px] font-semibold text-[#FACC15] backdrop-blur-md">
                          <Star className="h-2.5 w-2.5 fill-[#FACC15]" />
                          {rec.rating}
                        </span>
                      )}
                    </div>
                    <div className="space-y-1 p-2.5">
                      <p className="line-clamp-1 text-xs font-semibold text-[#FAFAFA]">
                        {rec.title}
                      </p>
                      <p className="text-[11px] text-[#A1A1AA] tabular-nums">
                        {rec.year || "TBA"} · {rec.mediaType.toUpperCase()}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
