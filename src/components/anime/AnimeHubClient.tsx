"use client";

import * as React from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { AiringTodayCarousel } from "@/components/anime/AiringTodayCarousel";
import { HeroBanner } from "@/components/home/HeroBanner";
import { MediaCarousel } from "@/components/home/MediaCarousel";
import { MediaCard } from "@/components/media/MediaCard";
import { QuickPreviewSheet } from "@/components/media/QuickPreviewSheet";
import { Skeleton } from "@/components/ui/skeleton";
import { getAnimeHubData, type AnimeSeason } from "@/lib/anilist";
import { cn } from "@/lib/utils";
import type { AiringScheduleItem, MediaItem } from "@/types/media";

const STUDIOS = [
  "MAPPA",
  "ufotable",
  "Wit Studio",
  "Madhouse",
  "Bones",
  "Kyoto Animation",
  "A-1 Pictures",
  "CloverWorks",
] as const;

const SEASONS: { value: AnimeSeason; label: string }[] = [
  { value: "WINTER", label: "Winter" },
  { value: "SPRING", label: "Spring" },
  { value: "SUMMER", label: "Summer" },
  { value: "FALL", label: "Fall" },
];

interface AnimeHubClientProps {
  initialTrending: MediaItem[];
  airingToday: AiringScheduleItem[];
  initialSeason: AnimeSeason;
  initialYear: number;
  seasonalByTab: Record<AnimeSeason, MediaItem[]>;
  studioMap: Record<string, MediaItem[]>;
  topAllTime: MediaItem[];
  animeMovies: MediaItem[];
}

export function AnimeHubClient({
  initialTrending,
  airingToday,
  initialSeason,
  initialYear,
  seasonalByTab,
  studioMap,
  topAllTime,
  animeMovies,
}: AnimeHubClientProps) {
  const [hubData, setHubData] = React.useState({
    trendingAnime: initialTrending,
    airingToday,
    seasonalByTab,
    studioMap,
    topAllTime,
    animeMovies,
  });
  const [loadingFallback, setLoadingFallback] = React.useState(false);
  const [selectedSeason, setSelectedSeason] =
    React.useState<AnimeSeason>(initialSeason);
  const [selectedYear, setSelectedYear] = React.useState<string>(
    String(initialYear)
  );
  const [selectedStudio, setSelectedStudio] = React.useState<string>("MAPPA");
  const [previewItem, setPreviewItem] = React.useState<MediaItem | null>(null);

  React.useEffect(() => {
    if (initialTrending.length > 0 || topAllTime.length > 0) return;
    let cancelled = false;
    setLoadingFallback(true);

    getAnimeHubData(initialYear, STUDIOS)
      .then((data) => {
        if (cancelled) return;
        if (
          data.trendingAnime.length > 0 ||
          data.topAllTime.length > 0 ||
          data.animeMovies.length > 0
        ) {
          setHubData(data);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoadingFallback(false);
      });

    return () => {
      cancelled = true;
    };
  }, [initialTrending.length, initialYear, topAllTime.length]);

  const studioItems = hubData.studioMap[selectedStudio] || [];
  const years = [initialYear, initialYear - 1, initialYear - 2, initialYear - 3];

  const filterByYear = (list: MediaItem[]) => {
    const yr = Number(selectedYear);
    if (yr === initialYear) return list;
    const matched = list.filter((i) => Number(i.year) === yr);
    return matched.length > 0 ? matched : list;
  };

  return (
    <div className="space-y-10 pb-20">
      {loadingFallback && hubData.trendingAnime.length === 0 ? (
        <div
          aria-busy="true"
          aria-label="Loading Anime Hub spotlight"
          className="relative h-[68vh] min-h-[500px] max-h-[680px] w-full overflow-hidden bg-[#09090B]"
        >
          <Skeleton className="h-full w-full rounded-none bg-[#121215]" />
        </div>
      ) : (
        <HeroBanner items={hubData.trendingAnime.slice(0, 5)} />
      )}

      <div className="space-y-12">
        <AiringTodayCarousel items={hubData.airingToday} />

      {/* Seasonal Anime Tabs + Year Select */}
      <section className="space-y-5 px-4 sm:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="font-display text-lg font-semibold tracking-tight text-[#FAFAFA] sm:text-xl">
            Seasonal Anime
          </h2>
          <div className="flex flex-wrap items-center gap-3">
            <Select value={selectedYear} onValueChange={setSelectedYear}>
              <SelectTrigger
                aria-label="Select anime year"
                className="w-[120px]"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {years.map((y) => (
                  <SelectItem key={y} value={String(y)}>
                    {y}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <Tabs
          value={selectedSeason}
          onValueChange={(v) => setSelectedSeason(v as AnimeSeason)}
        >
          <TabsList className="flex-wrap">
            {SEASONS.map((s) => (
              <TabsTrigger key={s.value} value={s.value}>
                {s.label}
              </TabsTrigger>
            ))}
          </TabsList>

          {SEASONS.map((s) => {
            const seasonItems = filterByYear(
              hubData.seasonalByTab[s.value] || []
            );
            return (
              <TabsContent key={s.value} value={s.value}>
                {loadingFallback && seasonItems.length === 0 ? (
                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                    {Array.from({ length: 6 }).map((_, idx) => (
                      <MediaCard key={idx} loading />
                    ))}
                  </div>
                ) : seasonItems.length > 0 ? (
                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                    {seasonItems.slice(0, 12).map((item) => (
                      <MediaCard
                        key={item.key}
                        item={item}
                        onQuickPreview={setPreviewItem}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="rounded-xl border border-white/[0.08] bg-[#121215] p-6 text-sm text-[#A1A1AA]">
                    No seasonal titles available right now.
                  </div>
                )}
              </TabsContent>
            );
          })}
        </Tabs>
      </section>

      <MediaCarousel
        title="Top All-Time Anime"
        items={hubData.topAllTime}
        loading={loadingFallback}
      />

      <MediaCarousel
        title="Anime Movies"
        items={hubData.animeMovies}
        loading={loadingFallback}
      />

      {/* Explore by Studio */}
      <section className="space-y-5 px-4 sm:px-8">
        <div className="space-y-3">
          <h2 className="font-display text-lg font-semibold tracking-tight text-[#FAFAFA] sm:text-xl">
            Explore by Studio
          </h2>
          <div className="flex flex-wrap gap-2">
            {STUDIOS.map((studio) => {
              const active = studio === selectedStudio;
              return (
                <button
                  key={studio}
                  type="button"
                  onClick={() => setSelectedStudio(studio)}
                  aria-pressed={active}
                  className={cn(
                    "min-h-[44px] rounded-full px-4 py-2 text-xs font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF]",
                    active
                      ? "bg-[#F7F4EF] text-[#09090B]"
                      : "border border-white/[0.08] bg-[#121215] text-[#A1A1AA] hover:text-[#FAFAFA]"
                  )}
                >
                  {studio}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {studioItems.slice(0, 12).map((item) => (
            <MediaCard
              key={item.key}
              item={item}
              onQuickPreview={setPreviewItem}
            />
          ))}
        </div>
      </section>

      <QuickPreviewSheet
        item={previewItem}
        open={Boolean(previewItem)}
        onOpenChange={(open) => {
          if (!open) setPreviewItem(null);
        }}
      />
      </div>
    </div>
  );
}
