"use client";

import * as React from "react";
import Link from "next/link";
import { CheckCircle2, Film, Play, Star } from "lucide-react";
import { getContinueWatching, STORAGE_SYNC_EVENT } from "@/lib/storage";
import { cn } from "@/lib/utils";
import type { MediaItem } from "@/types/media";

interface CollectionProgressGridProps {
  parts: MediaItem[];
}

export function CollectionProgressGrid({ parts }: CollectionProgressGridProps) {
  const [watchedKeys, setWatchedKeys] = React.useState<Set<string>>(new Set());

  React.useEffect(() => {
    const sync = () => {
      const history = getContinueWatching();
      const set = new Set<string>();
      for (const entry of history) {
        if (entry.currentTime > 30) {
          set.add(entry.key);
        }
      }
      setWatchedKeys(set);
    };
    sync();
    window.addEventListener(STORAGE_SYNC_EVENT, sync);
    return () => window.removeEventListener(STORAGE_SYNC_EVENT, sync);
  }, []);

  const watchedCount = parts.filter((p) => watchedKeys.has(p.key)).length;
  const pct =
    parts.length > 0 ? Math.round((watchedCount / parts.length) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 rounded-2xl border border-white/[0.08] bg-[#121215] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-0.5">
          <p className="text-sm font-semibold text-[#FAFAFA]">
            Saga Progress
          </p>
          <p className="text-xs text-[#A1A1AA] tabular-nums">
            {watchedCount} of {parts.length} films watched ({pct}%)
          </p>
        </div>

        <div
          role="progressbar"
          aria-valuenow={pct}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`Saga progress: ${watchedCount} of ${parts.length} watched`}
          className="h-2 w-full overflow-hidden rounded-full bg-white/[0.08] sm:w-64"
        >
          <div
            className="h-full rounded-full bg-[#E11D48] transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {parts.map((part, index) => {
          const isWatched = watchedKeys.has(part.key);
          return (
            <Link
              key={part.key}
              href={`/watch/movie/${part.id}`}
              prefetch={false}
              className={cn(
                "group flex gap-4 rounded-2xl border p-3.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF]",
                isWatched
                  ? "border-emerald-500/35 bg-[#121816]"
                  : "border-white/[0.08] bg-[#121215] hover:border-white/[0.2] hover:bg-[#17171B]"
              )}
            >
              <div className="relative aspect-[2/3] w-20 shrink-0 overflow-hidden rounded-xl border border-white/[0.06] bg-[#1E1E24]">
                {part.posterUrl ? (
                  <img
                    src={part.posterUrl}
                    alt={part.title}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center">
                    <Film className="h-6 w-6 text-[#A1A1AA]" />
                  </div>
                )}
                <span className="absolute left-1.5 top-1.5 rounded-md bg-[#09090B]/85 px-1.5 py-0.5 text-[10px] font-semibold text-[#FAFAFA] tabular-nums">
                  #{index + 1}
                </span>
              </div>

              <div className="flex min-w-0 flex-1 flex-col justify-between py-0.5">
                <div className="space-y-1">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="line-clamp-2 text-sm font-semibold text-[#FAFAFA]">
                      {part.title}
                    </h2>
                    {isWatched && (
                      <CheckCircle2
                        aria-label="Watched"
                        className="h-4 w-4 shrink-0 text-emerald-400"
                      />
                    )}
                  </div>

                  <div className="flex items-center gap-2 text-xs text-[#A1A1AA] tabular-nums">
                    <span>{part.year || "TBA"}</span>
                    {part.rating > 0 && (
                      <span className="inline-flex items-center gap-1 text-[#FACC15]">
                        <Star className="h-3 w-3 fill-[#FACC15]" />
                        {part.rating}
                      </span>
                    )}
                  </div>

                  {part.overview && (
                    <p className="line-clamp-2 text-xs leading-relaxed text-[#A1A1AA]">
                      {part.overview}
                    </p>
                  )}
                </div>

                <div className="pt-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#F7F4EF] group-hover:underline">
                    <Play className="h-3 w-3 fill-current" />
                    {isWatched ? "Watch again" : "Watch now"}
                  </span>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
