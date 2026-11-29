"use client";

import * as React from "react";
import { MediaCarousel } from "@/components/home/MediaCarousel";
import { getTrendingAnime } from "@/lib/anilist";
import type { MediaItem } from "@/types/media";

export function TrendingAnimeRow({
  initialItems,
}: {
  initialItems: MediaItem[];
}) {
  const [items, setItems] = React.useState<MediaItem[]>(initialItems);

  React.useEffect(() => {
    if (initialItems.length > 0) return;
    let cancelled = false;

    getTrendingAnime(16)
      .then((res) => {
        if (!cancelled && res.length > 0) {
          setItems(res);
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [initialItems.length]);

  if (items.length === 0) return null;

  return <MediaCarousel title="Trending Anime" items={items} />;
}
