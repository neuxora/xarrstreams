"use client";

import * as React from "react";
import { MediaCard } from "@/components/media/MediaCard";
import { QuickPreviewSheet } from "@/components/media/QuickPreviewSheet";
import { Skeleton } from "@/components/ui/skeleton";
import type { MediaItem } from "@/types/media";

export function CatalogGrid({
  items,
  loading = false,
}: {
  items: MediaItem[];
  loading?: boolean;
}) {
  const [previewItem, setPreviewItem] = React.useState<MediaItem | null>(null);

  if (loading) {
    return (
      <div
        aria-busy="true"
        aria-label="Loading catalog results"
        className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6"
      >
        {Array.from({ length: 12 }, (_, idx) => (
          <Skeleton key={idx} className="aspect-[2/3] w-full rounded-xl" />
        ))}
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="rounded-2xl border border-white/[0.08] bg-[#121215] p-10 text-center text-sm text-[#A1A1AA]">
        No titles matched the selected filters. Try widening your criteria or
        verifying your TMDB API key in environment settings.
      </div>
    );
  }

  return (
    <>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
        {items.map((item) => (
          <MediaCard
            key={item.key}
            item={item}
            onQuickPreview={setPreviewItem}
          />
        ))}
      </div>

      <QuickPreviewSheet
        item={previewItem}
        open={Boolean(previewItem)}
        onOpenChange={(open) => {
          if (!open) setPreviewItem(null);
        }}
      />
    </>
  );
}
