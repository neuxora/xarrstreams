"use client";

import Link from "next/link";
import { ChevronRight, Layers } from "lucide-react";
import { cn } from "@/lib/utils";
import type { CollectionSummary, MediaItem } from "@/types/media";

interface CollectionSagaCardProps {
  collection: CollectionSummary;
  parts: MediaItem[];
  currentMovieId: number;
}

export function CollectionSagaCard({
  collection,
  parts,
  currentMovieId,
}: CollectionSagaCardProps) {
  return (
    <section className="mx-auto max-w-6xl space-y-4 rounded-2xl border border-white/[0.08] bg-[#121215] p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Layers className="h-4 w-4 text-[#E11D48]" aria-hidden="true" />
          <div>
            <p className="text-xs font-medium text-[#A1A1AA]">
              Franchise Collection
            </p>
            <h2 className="font-display text-lg font-semibold text-[#FAFAFA]">
              {collection.name}
            </h2>
          </div>
        </div>
        <Link
          href={`/collection/${collection.id}`}
          prefetch={false}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-white/10 bg-[#1E1E24] px-3.5 text-xs font-medium text-[#FAFAFA] transition-colors hover:bg-white/10"
        >
          View full saga
          <ChevronRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {parts.length > 0 && (
        <div className="flex gap-3 overflow-x-auto pb-1">
          {parts.map((part, idx) => {
            const isCurrent = part.id === currentMovieId;
            return (
              <Link
                key={part.key}
                href={`/watch/movie/${part.id}`}
                prefetch={false}
                className={cn(
                  "flex min-w-[200px] max-w-[200px] shrink-0 items-center gap-3 rounded-xl border p-2.5 transition-colors",
                  isCurrent
                    ? "border-[#F7F4EF] bg-[#1E1E24]"
                    : "border-white/[0.06] bg-[#09090B]/70 hover:bg-[#1E1E24]"
                )}
              >
                <div className="h-14 w-10 shrink-0 overflow-hidden rounded-md bg-[#1E1E24]">
                  {part.posterUrl && (
                    <img
                      src={part.posterUrl}
                      alt={part.title}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] text-[#A1A1AA] tabular-nums">
                    Part {idx + 1} · {part.year || "TBA"}
                  </p>
                  <p className="truncate text-xs font-semibold text-[#FAFAFA]">
                    {part.title}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}
