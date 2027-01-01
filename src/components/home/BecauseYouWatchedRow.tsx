"use client";

import * as React from "react";
import { MediaCarousel } from "@/components/home/MediaCarousel";
import { useI18n } from "@/components/layout/LanguageProvider";
import {
  getContinueWatching,
  getMyList,
  STORAGE_SYNC_EVENT,
} from "@/lib/storage";
import { getAnimeDetail } from "@/lib/anilist";
import type { MediaItem, MediaType } from "@/types/media";

interface SeedTitle {
  key: string;
  id: number;
  mediaType: MediaType;
  title: string;
}

export function BecauseYouWatchedRow() {
  const { t } = useI18n();
  const [seed, setSeed] = React.useState<SeedTitle | null>(null);
  const [items, setItems] = React.useState<MediaItem[]>([]);

  React.useEffect(() => {
    const pickSeed = () => {
      const history = getContinueWatching();
      if (history.length > 0) {
        const first = history[0];
        setSeed({
          key: first.key,
          id: first.id,
          mediaType: first.mediaType,
          title: first.title,
        });
        return;
      }
      const list = getMyList();
      if (list.length > 0) {
        const first = list[0];
        setSeed({
          key: first.key,
          id: first.id,
          mediaType: first.mediaType,
          title: first.title,
        });
        return;
      }
      setSeed(null);
    };

    pickSeed();
    window.addEventListener(STORAGE_SYNC_EVENT, pickSeed);
    return () => window.removeEventListener(STORAGE_SYNC_EVENT, pickSeed);
  }, []);

  const seedId = seed?.id;
  const seedType = seed?.mediaType;

  React.useEffect(() => {
    if (!seedId || !seedType) {
      setItems([]);
      return;
    }

    let cancelled = false;
    const controller = new AbortController();

    // AniList memblokir Cloudflare Workers, jadi data anime diambil langsung dari browser.
    const request: Promise<{ items?: MediaItem[] }> =
      seedType === "anime"
        ? getAnimeDetail(seedId).then((detail) => ({ items: detail?.recommendations }))
        : fetch(`/api/recommendations?type=${seedType}&id=${seedId}`, {
            signal: controller.signal,
          }).then((res) => (res.ok ? res.json() : { items: [] }));

    request
      .then((data) => {
        if (!cancelled && Array.isArray(data.items)) {
          setItems(data.items.slice(0, 14));
        }
      })
      .catch(() => {
        // Ignore abort or transient network failures
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [seedId, seedType]);

  if (!seed || items.length === 0) return null;

  return (
    <MediaCarousel
      title={`${t.home.becauseYouWatchedPrefix} ${seed.title}`}
      items={items}
    />
  );
}
