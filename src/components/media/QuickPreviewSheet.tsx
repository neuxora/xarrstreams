"use client";

import * as React from "react";
import Link from "next/link";
import {
  Bookmark,
  Check,
  Clapperboard,
  Download,
  Film,
  Play,
  Star,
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
import { TrailerModal } from "@/components/media/TrailerModal";
import { getWatchHref } from "@/components/layout/CommandSearch";
import { useI18n } from "@/components/layout/LanguageProvider";
import {
  isInMyList,
  STORAGE_SYNC_EVENT,
  toggleMyListItem,
} from "@/lib/storage";
import type { MediaItem } from "@/types/media";

interface QuickPreviewSheetProps {
  item: MediaItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function QuickPreviewSheet({
  item,
  open,
  onOpenChange,
}: QuickPreviewSheetProps) {
  const { t } = useI18n();
  const [inList, setInList] = React.useState(false);
  const [trailerOpen, setTrailerOpen] = React.useState(false);

  React.useEffect(() => {
    if (!item) return;
    const sync = () => setInList(isInMyList(item.key));
    sync();
    window.addEventListener(STORAGE_SYNC_EVENT, sync);
    return () => window.removeEventListener(STORAGE_SYNC_EVENT, sync);
  }, [item]);

  if (!item) return null;

  const watchHref = getWatchHref(item);

  const handleToggleList = () => {
    const res = toggleMyListItem({
      key: item.key,
      id: item.id,
      mediaType: item.mediaType,
      title: item.title,
      posterPath: item.posterUrl,
      rating: item.rating,
      year: item.year,
      genres: item.genres,
    });
    setInList(res.added);
    toast.success(
      res.added
        ? `Added "${item.title}" to My List`
        : `Removed "${item.title}" from My List`
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl overflow-hidden rounded-3xl p-0 gap-0">
        {/* Netflix-style cinematic backdrop hero */}
        <div className="relative aspect-[16/9] max-h-[340px] w-full overflow-hidden bg-[#0B0E14]">
          {item.backdropUrl || item.posterUrl ? (
            <img
              src={item.backdropUrl || item.posterUrl || ""}
              alt={item.title}
              className="h-full w-full object-cover object-center"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center">
              <Film className="h-12 w-12 text-[#A1A1AA]" strokeWidth={1.5} />
            </div>
          )}

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B1220] via-[#0B1220]/35 to-black/20"
          />

          <div className="absolute inset-x-0 bottom-0 space-y-2.5 px-6 pb-5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="warm" className="uppercase text-[10px]">
                {item.mediaType}
              </Badge>
              {item.mediaType === "anime" ? (
                <Badge variant="default" className="text-[10px]">
                  SUB &amp; DUB
                </Badge>
              ) : (
                <Badge variant="default" className="text-[10px]">
                  4K HDR
                </Badge>
              )}
              {item.rating > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-black/60 px-2 py-0.5 text-xs font-semibold text-[#FACC15] backdrop-blur-md tabular-nums">
                  <Star className="h-3 w-3 fill-[#FACC15]" />
                  {item.rating}
                </span>
              )}
              {item.year && (
                <span className="text-xs font-medium text-[#E4E4E7] tabular-nums">
                  {item.year}
                </span>
              )}
            </div>

            <DialogTitle className="font-display text-2xl font-bold leading-tight text-white drop-shadow-lg sm:text-3xl">
              {item.title}
            </DialogTitle>
          </div>
        </div>

        {/* Compact Netflix-style detail body */}
        <div className="space-y-4 px-6 pb-6 pt-4">
          <div className="flex flex-wrap items-center gap-2.5">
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
              onClick={() => setTrailerOpen(true)}
            >
              <Clapperboard className="h-4 w-4" strokeWidth={1.75} />
              {t.preview.trailer}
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
          </div>

          <DialogDescription className="line-clamp-4 text-sm leading-relaxed text-[#D4D4D8]">
            {item.overview || t.preview.fallbackSynopsis}
          </DialogDescription>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            {item.genres.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {item.genres.slice(0, 5).map((genre) => (
                  <Badge key={genre} variant="default" className="text-[11px]">
                    {genre}
                  </Badge>
                ))}
              </div>
            )}

            {item.studio && (
              <p className="text-xs text-[#A1A1AA]">
                {t.preview.studioLabel}:{" "}
                <span className="font-medium text-[#FAFAFA]">{item.studio}</span>
              </p>
            )}
          </div>
        </div>
      </DialogContent>
      <TrailerModal
        open={trailerOpen}
        onOpenChange={setTrailerOpen}
        mediaType={item.mediaType}
        id={item.id}
        title={item.title}
      />
    </Dialog>
  );
}
