"use client";

import * as React from "react";
import Link from "next/link";
import useEmblaCarousel from "embla-carousel-react";
import { Film, Play, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  clearContinueWatching,
  getContinueWatching,
  removeContinueWatchingItem,
  STORAGE_SYNC_EVENT,
} from "@/lib/storage";
import type { WatchProgressItem } from "@/types/media";

function formatRemaining(currentTime: number, duration: number): string {
  if (!duration || duration <= currentTime) return "Resume";
  const mins = Math.max(1, Math.round((duration - currentTime) / 60));
  return `${mins}m left`;
}

function getProgressHref(item: WatchProgressItem): string {
  if (item.mediaType === "movie") return `/watch/movie/${item.id}`;
  if (item.mediaType === "tv") {
    return `/watch/tv/${item.id}/${item.season || 1}/${item.episode || 1}`;
  }
  return `/watch/anime/${item.id}/${item.episode || 1}`;
}

export function ContinueWatchingRow() {
  const [items, setItems] = React.useState<WatchProgressItem[]>([]);
  const [confirmClear, setConfirmClear] = React.useState(false);
  const [emblaRef] = useEmblaCarousel({
    dragFree: true,
    containScroll: "trimSnaps",
    align: "start",
  });

  React.useEffect(() => {
    const sync = () => setItems(getContinueWatching());
    sync();
    window.addEventListener(STORAGE_SYNC_EVENT, sync);
    return () => window.removeEventListener(STORAGE_SYNC_EVENT, sync);
  }, []);

  React.useEffect(() => {
    if (!confirmClear) return;
    const timer = window.setTimeout(() => setConfirmClear(false), 4000);
    return () => window.clearTimeout(timer);
  }, [confirmClear]);

  if (items.length === 0) return null;

  const handleRemoveOne = (item: WatchProgressItem) => {
    const next = removeContinueWatchingItem(item.key);
    setItems(next);
    toast.success(`"${item.title}" dihapus dari Continue Watching`);

    void fetch("/api/progress", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mediaKey: item.key }),
    }).catch(() => {});
  };

  const handleClearAll = () => {
    if (!confirmClear) {
      setConfirmClear(true);
      return;
    }
    clearContinueWatching();
    setItems([]);
    setConfirmClear(false);
    toast.success("Semua riwayat Continue Watching dihapus");

    void fetch("/api/progress", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ clearAll: true }),
    }).catch(() => {});
  };

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-4 px-4 sm:px-8">
        <h2 className="font-display text-lg font-semibold tracking-tight text-[#FAFAFA] sm:text-xl">
          Continue Watching
        </h2>

        <Button
          type="button"
          size="sm"
          variant={confirmClear ? "accent" : "ghost"}
          onClick={handleClearAll}
          className="h-9 gap-1.5 text-xs"
        >
          <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
          <span>{confirmClear ? "Yakin Hapus?" : "Hapus Semua"}</span>
        </Button>
      </div>

      <div ref={emblaRef} className="overflow-hidden px-4 sm:px-8">
        <div className="flex gap-4">
          {items.map((item) => {
            const pct =
              item.duration > 0
                ? Math.min(100, Math.max(4, (item.currentTime / item.duration) * 100))
                : 15;

            return (
              <div
                key={item.key}
                className="group relative min-w-[260px] max-w-[260px] shrink-0 overflow-hidden rounded-xl border border-white/[0.08] bg-[#121215] sm:min-w-[300px] sm:max-w-[300px]"
              >
                <Link
                  href={getProgressHref(item)}
                  className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF]"
                >
                  <div className="relative aspect-video w-full overflow-hidden bg-[#1E1E24]">
                    {item.backdropPath ? (
                      <img
                        src={item.backdropPath}
                        alt={item.title}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center">
                        <Film className="h-8 w-8 text-[#A1A1AA]" strokeWidth={1.75} />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                    <div className="absolute inset-0 flex items-center justify-center opacity-0 transition-opacity group-hover:opacity-100">
                      <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#F7F4EF] text-[#09090B] shadow-lg">
                        <Play className="h-4 w-4 fill-current" />
                      </span>
                    </div>
                  </div>

                  {/* #E11D48 Progress Bar */}
                  <div className="h-1 w-full bg-white/10">
                    <div
                      className="h-full bg-[#E11D48]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between gap-2 p-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-[#FAFAFA]">
                        {item.title}
                      </p>
                      <p className="text-xs text-[#A1A1AA] tabular-nums">
                        {item.mediaType === "tv"
                          ? `S${item.season || 1} · E${item.episode || 1}`
                          : item.mediaType === "anime"
                          ? `Episode ${item.episode || 1}`
                          : "Movie"}
                      </p>
                    </div>
                    <span className="shrink-0 text-xs font-medium text-[#A1A1AA] tabular-nums">
                      {formatRemaining(item.currentTime, item.duration)}
                    </span>
                  </div>
                </Link>

                {/* Sibling remove button (not nested inside Link for valid HTML & a11y) */}
                <button
                  type="button"
                  onClick={() => handleRemoveOne(item)}
                  aria-label={`Hapus ${item.title} dari Continue Watching`}
                  className="absolute right-2 top-2 z-10 inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-black/75 text-[#FAFAFA] backdrop-blur-md transition-all hover:bg-[#E11D48] md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100 cursor-pointer focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF]"
                >
                  <X className="h-4 w-4" strokeWidth={1.75} />
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
