"use client";

import * as React from "react";
import Link from "next/link";
import { Film, NotebookPen, Search, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { deleteDiaryEntry } from "@/lib/storage";
import { buildWatchHref } from "@/lib/urls";
import { cn } from "@/lib/utils";
import type { WatchDiaryEntry } from "@/types/media";

interface WatchDiaryListProps {
  entries: WatchDiaryEntry[];
  onChange: (next: WatchDiaryEntry[]) => void;
}

const RATING_FILTERS = [
  { label: "All", min: 0 },
  { label: "5★", min: 5 },
  { label: "4★+", min: 4 },
  { label: "3★+", min: 3 },
] as const;

export function WatchDiaryList({ entries, onChange }: WatchDiaryListProps) {
  const [query, setQuery] = React.useState("");
  const [minStars, setMinStars] = React.useState(0);

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries.filter((entry) => {
      if (entry.rating < minStars) return false;
      if (!q) return true;
      return (
        entry.title.toLowerCase().includes(q) ||
        entry.note.toLowerCase().includes(q)
      );
    });
  }, [entries, minStars, query]);

  const handleDelete = (entry: WatchDiaryEntry) => {
    const next = deleteDiaryEntry(entry.key);
    onChange(next);
    toast.success(`Removed "${entry.title}" from Watch Diary.`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="relative w-full sm:max-w-sm">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A1A1AA]"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search watch diary..."
            aria-label="Search watch diary"
            className="h-10 w-full rounded-xl border border-white/[0.1] bg-[#121215] pl-9 pr-3 text-sm text-[#FAFAFA] placeholder:text-[#A1A1AA] focus:outline-none focus:ring-2 focus:ring-[#F7F4EF]"
          />
        </div>

        <div
          role="group"
          aria-label="Filter diary by star rating"
          className="flex flex-wrap items-center gap-1.5"
        >
          {RATING_FILTERS.map((f) => (
            <button
              key={f.label}
              type="button"
              onClick={() => setMinStars(f.min)}
              aria-pressed={minStars === f.min}
              className={cn(
                "min-h-[36px] cursor-pointer rounded-full px-3.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF]",
                minStars === f.min
                  ? "bg-[#F7F4EF] text-[#09090B]"
                  : "bg-white/[0.06] text-[#A1A1AA] hover:bg-white/[0.1] hover:text-[#FAFAFA]"
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-white/[0.08] bg-[#121215] p-10 text-center text-sm text-[#A1A1AA]">
          <NotebookPen className="h-6 w-6 text-[#A1A1AA]" aria-hidden="true" />
          <p>
            {entries.length === 0
              ? "Your watch diary is empty. Rate any movie, series, or anime on its watch page."
              : "No diary entries matched your filter."}
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((entry) => (
            <article
              key={entry.key}
              className="flex items-start gap-4 rounded-2xl border border-white/[0.08] bg-[#121215] p-4"
            >
              <Link
                href={buildWatchHref(entry)}
                prefetch={false}
                aria-label={entry.title}
                className="relative aspect-[2/3] w-16 shrink-0 overflow-hidden rounded-lg bg-[#1E1E24] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF]"
              >
                {entry.posterPath ? (
                  <img
                    src={entry.posterPath}
                    alt={entry.title}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center">
                    <Film className="h-5 w-5 text-[#A1A1AA]" />
                  </div>
                )}
              </Link>

              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <Link
                    href={buildWatchHref(entry)}
                    prefetch={false}
                    className="truncate font-display text-base font-semibold text-[#FAFAFA] hover:underline"
                  >
                    {entry.title}
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleDelete(entry)}
                    aria-label={`Delete diary entry for ${entry.title}`}
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#A1A1AA] transition-colors hover:bg-white/10 hover:text-[#FDA4AF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="flex items-center gap-2 text-xs text-[#A1A1AA] tabular-nums">
                  <span
                    role="img"
                    className="inline-flex items-center gap-0.5"
                    aria-label={`Rated ${entry.rating} out of 5 stars`}
                  >
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star
                        key={n}
                        className={cn(
                          "h-3.5 w-3.5",
                          n <= entry.rating
                            ? "fill-[#FACC15] text-[#FACC15]"
                            : "text-white/20"
                        )}
                      />
                    ))}
                  </span>
                  <span className="uppercase">{entry.mediaType}</span>
                  {entry.year && <span>· {entry.year}</span>}
                </div>

                {entry.note && (
                  <p className="text-xs leading-relaxed text-[#D4D4D8] sm:text-sm">
                    &ldquo;{entry.note}&rdquo;
                  </p>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
