"use client";

import * as React from "react";
import Link from "next/link";
import { motion } from "motion/react";
import {
  autoUpdate,
  flip,
  FloatingPortal,
  offset,
  shift,
  useFloating,
  useHover,
  useInteractions,
} from "@floating-ui/react";
import { Bookmark, Check, Film, Info, Play, Star } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { getWatchHref } from "@/components/layout/CommandSearch";
import {
  isInMyList,
  STORAGE_SYNC_EVENT,
  toggleMyListItem,
} from "@/lib/storage";
import type { MediaItem } from "@/types/media";

interface MediaCardProps {
  item?: MediaItem;
  rank?: number;
  loading?: boolean;
  error?: boolean;
  onQuickPreview?: (item: MediaItem) => void;
}

export function MediaCard({
  item,
  rank,
  loading = false,
  error = false,
  onQuickPreview,
}: MediaCardProps) {
  const [hoverOpen, setHoverOpen] = React.useState(false);
  const [inList, setInList] = React.useState(false);

  const { refs, floatingStyles, context } = useFloating({
    open: hoverOpen,
    onOpenChange: setHoverOpen,
    placement: "right-start",
    whileElementsMounted: autoUpdate,
    middleware: [offset(8), flip(), shift({ padding: 12 })],
  });

  const hover = useHover(context, {
    delay: { open: 300, close: 80 },
    mouseOnly: true,
  });

  const { getReferenceProps, getFloatingProps } = useInteractions([hover]);

  React.useEffect(() => {
    if (!item) return;
    const sync = () => setInList(isInMyList(item.key));
    sync();
    window.addEventListener(STORAGE_SYNC_EVENT, sync);
    return () => window.removeEventListener(STORAGE_SYNC_EVENT, sync);
  }, [item]);

  if (loading) {
    return (
      <div className="space-y-2.5">
        <Skeleton className="aspect-[2/3] w-full rounded-xl" />
        <Skeleton className="h-4 w-4/5" />
        <Skeleton className="h-3 w-1/2" />
      </div>
    );
  }

  if (error || !item) {
    return (
      <div className="flex aspect-[2/3] w-full flex-col items-center justify-center rounded-xl border border-white/[0.08] bg-[#121215] p-4 text-center text-xs text-[#A1A1AA]">
        <Film className="mb-2 h-6 w-6 opacity-60" strokeWidth={1.75} />
        <span>Title unavailable</span>
      </div>
    );
  }

  const href = getWatchHref(item);

  const handleToggleList = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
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
    <>
      <motion.article
        ref={refs.setReference}
        {...getReferenceProps()}
        whileHover={{ scale: 1.03, y: -2 }}
        transition={{ type: "spring", stiffness: 380, damping: 30 }}
        className="group relative flex flex-col"
      >
        <div
          onMouseMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            e.currentTarget.style.setProperty("--mx", `${e.clientX - rect.left}px`);
            e.currentTarget.style.setProperty("--my", `${e.clientY - rect.top}px`);
          }}
          className="card-spotlight relative aspect-[2/3] w-full overflow-hidden rounded-xl border border-white/[0.08] bg-[#121215]"
        >
          <Link
            href={href}
            prefetch={false}
            aria-label={`Watch ${item.title}`}
            className="block h-full w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF]"
          >
            {item.posterUrl ? (
              <img
                src={item.posterUrl}
                alt={item.title}
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-[#1E1E24] p-3 text-center text-xs text-[#A1A1AA]">
                <Film className="h-7 w-7 opacity-60" strokeWidth={1.75} />
                <span className="line-clamp-2">{item.title}</span>
              </div>
            )}

            <div
              className={
                typeof rank === "number"
                  ? "pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/95 via-black/55 to-transparent"
                  : "pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/75 via-black/20 to-transparent opacity-80"
              }
            />
          </Link>

          {item.badge && (
            <div className="pointer-events-none absolute left-2.5 top-2.5">
              <Badge variant={item.badge === "New episode" || item.badge === "New release" ? "new" : "default"}>
                {item.badge}
              </Badge>
            </div>
          )}

          {typeof rank === "number" && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-1 left-2 font-display text-5xl font-bold leading-none tracking-tighter text-white [text-shadow:0_2px_14px_rgba(0,0,0,0.98),0_0_3px_rgba(0,0,0,1)] tabular-nums"
            >
              {String(rank).padStart(2, "0")}
            </span>
          )}

          <div className="absolute right-2 top-2 flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
            <button
              type="button"
              onClick={handleToggleList}
              aria-label={inList ? `Remove ${item.title} from My List` : `Add ${item.title} to My List`}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-black/75 text-[#FAFAFA] backdrop-blur-md border border-white/15 hover:bg-[#F7F4EF] hover:text-[#09090B] cursor-pointer"
            >
              {inList ? (
                <Check className="h-4 w-4 text-[#10B981]" strokeWidth={1.75} />
              ) : (
                <Bookmark className="h-4 w-4" strokeWidth={1.75} />
              )}
            </button>
            {onQuickPreview && (
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onQuickPreview(item);
                }}
                aria-label={`More info about ${item.title}`}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-black/75 text-[#FAFAFA] backdrop-blur-md border border-white/15 hover:bg-[#F7F4EF] hover:text-[#09090B] cursor-pointer"
              >
                <Info className="h-4 w-4" strokeWidth={1.75} />
              </button>
            )}
          </div>
        </div>

        <div className="mt-2.5 min-h-[44px] space-y-1">
          <Link
            href={href}
            prefetch={false}
            className="line-clamp-1 block text-sm font-medium text-[#FAFAFA] hover:text-white"
          >
            {item.title}
          </Link>
          <div className="flex items-center gap-2 text-xs text-[#A1A1AA] tabular-nums">
            <span>{item.year || "TBA"}</span>
            <span>·</span>
            <span className="capitalize">{item.mediaType}</span>
            {item.rating > 0 && (
              <>
                <span>·</span>
                <span className="inline-flex items-center gap-0.5 text-[#FACC15]">
                  <Star className="h-3 w-3 fill-[#FACC15]" />
                  {item.rating}
                </span>
              </>
            )}
          </div>
        </div>
      </motion.article>

      {hoverOpen && (
        <FloatingPortal>
          <div
            ref={refs.setFloating}
            style={floatingStyles}
            {...getFloatingProps()}
            className="liquid-glass z-50 hidden w-72 rounded-2xl p-4 text-[#FAFAFA] md:block"
          >
            <div className="flex items-start justify-between gap-2">
              <h4 className="font-display text-sm font-semibold leading-snug text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.7)] line-clamp-2">
                {item.title}
              </h4>
              {item.rating > 0 && (
                <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-[#FACC15] tabular-nums">
                  <Star className="h-3 w-3 fill-[#FACC15]" />
                  {item.rating}
                </span>
              )}
            </div>
            <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-[#F4F4F5]/90 drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)]">
              {item.overview || "Stream instantly in HD with multi-language subtitles."}
            </p>
            {item.genres.length > 0 && (
              <div className="mt-2.5 flex flex-wrap gap-1">
                {item.genres.slice(0, 3).map((g) => (
                  <Badge key={g} variant="muted" className="text-[10px]">
                    {g}
                  </Badge>
                ))}
              </div>
            )}
            <div className="mt-3 flex items-center gap-2">
              <Link
                href={href}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#F7F4EF] px-3 py-1.5 text-xs font-medium text-[#09090B] hover:bg-white"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                Play
              </Link>
              {onQuickPreview && (
                <button
                  type="button"
                  onClick={() => {
                    setHoverOpen(false);
                    onQuickPreview(item);
                  }}
                  className="liquid-glass-subtle inline-flex items-center justify-center rounded-lg px-3 py-1.5 text-xs text-[#FAFAFA] hover:brightness-110 cursor-pointer"
                >
                  Details
                </button>
              )}
            </div>
          </div>
        </FloatingPortal>
      )}
    </>
  );
}
