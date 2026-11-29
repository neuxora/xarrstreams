"use client";

import * as React from "react";
import Link from "next/link";
import { Bookmark, Check, Clapperboard, Download, Film, Play, Star } from "lucide-react";
import { toast } from "sonner";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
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
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="p-0">
        <div className="relative h-56 w-full overflow-hidden bg-[#1E1E24]">
          {item.backdropUrl || item.posterUrl ? (
            <img
              src={item.backdropUrl || item.posterUrl || ""}
              alt={item.title}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center">
              <Film className="h-10 w-10 text-[#A1A1AA]" strokeWidth={1.75} />
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#121215] via-[#121215]/40 to-transparent" />
        </div>

        <div className="space-y-5 p-6">
          <SheetHeader>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="muted" className="uppercase">
                {item.mediaType}
              </Badge>
              {item.mediaType === "anime" ? (
                <Badge variant="default">SUB &amp; DUB</Badge>
              ) : (
                <Badge variant="default">4K HDR</Badge>
              )}
              {item.rating > 0 && (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-[#FACC15] tabular-nums">
                  <Star className="h-3.5 w-3.5 fill-[#FACC15]" />
                  {item.rating}
                </span>
              )}
              {item.year && (
                <span className="text-xs text-[#A1A1AA] tabular-nums">
                  {item.year}
                </span>
              )}
            </div>
            <SheetTitle className="text-2xl">{item.title}</SheetTitle>
            <SheetDescription className="text-sm leading-relaxed text-[#A1A1AA]">
              {item.overview || t.preview.fallbackSynopsis}
            </SheetDescription>
          </SheetHeader>

          {item.genres.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {item.genres.slice(0, 5).map((genre) => (
                <Badge key={genre} variant="muted">
                  {genre}
                </Badge>
              ))}
            </div>
          )}

          {item.studio && (
            <p className="text-xs text-[#A1A1AA]">
              {t.preview.studioLabel}:{" "}
              <span className="text-[#FAFAFA]">{item.studio}</span>
            </p>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Button asChild className="flex-1 min-w-[130px]">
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
              variant="outline"
              onClick={() => setTrailerOpen(true)}
            >
              <Clapperboard className="h-4 w-4" strokeWidth={1.75} />
              {t.preview.trailer}
            </Button>

            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={handleToggleList}
              aria-label={inList ? "Remove from My List" : "Add to My List"}
            >
              {inList ? (
                <Check className="h-4 w-4 text-[#10B981]" strokeWidth={1.75} />
              ) : (
                <Bookmark className="h-4 w-4" strokeWidth={1.75} />
              )}
            </Button>
          </div>
        </div>
      </SheetContent>
      <TrailerModal
        open={trailerOpen}
        onOpenChange={setTrailerOpen}
        mediaType={item.mediaType}
        id={item.id}
        title={item.title}
      />
    </Sheet>
  );
}
