"use client";

import * as React from "react";
import { ChevronDown, ChevronUp, Loader2 } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { AiringTodayCarousel } from "@/components/anime/AiringTodayCarousel";
import { HeroBanner } from "@/components/home/HeroBanner";
import { MediaCarousel } from "@/components/home/MediaCarousel";
import { MediaCard } from "@/components/media/MediaCard";
import { QuickPreviewSheet } from "@/components/media/QuickPreviewSheet";
import { Skeleton } from "@/components/ui/skeleton";
import {
  getAnimeByStudioPage,
  getAnimeHubData,
  type AnimeSeason,
} from "@/lib/anilist";
import { cn } from "@/lib/utils";
import type { AiringScheduleItem, MediaItem } from "@/types/media";

const TOP_STUDIOS = [
  "MAPPA",
  "ufotable",
  "Wit Studio",
  "Madhouse",
  "Bones",
  "Kyoto Animation",
  "A-1 Pictures",
  "CloverWorks",
] as const;

const MORE_STUDIOS = [
  "Studio Ghibli",
  "Trigger",
  "Production I.G",
  "Pierrot",
  "Toei Animation",
  "Sunrise",
  "Shaft",
  "David Production",
  "Science SARU",
  "CoMix Wave Films",
  "White Fox",
  "OLM",
  "TMS Entertainment",
  "J.C.Staff",
  "P.A. Works",
  "Gainax",
] as const;

const ALL_STUDIOS = [...TOP_STUDIOS, ...MORE_STUDIOS] as const;

interface StudioCacheEntry {
  items: MediaItem[];
  page: number;
  hasNextPage: boolean;
}

function buildInitialStudioCache(
  studioMap: Record<string, MediaItem[]>
): Record<string, StudioCacheEntry> {
  const cache: Record<string, StudioCacheEntry> = {};
  for (const [studio, items] of Object.entries(studioMap)) {
    if (items.length > 0) {
      cache[studio] = {
        items,
        page: 1,
        hasNextPage: items.length >= 12,
      };
    }
  }
  return cache;
}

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
  const [showAllStudios, setShowAllStudios] = React.useState(false);
  const [studioCache, setStudioCache] = React.useState<
    Record<string, StudioCacheEntry>
  >(() => buildInitialStudioCache(studioMap));
  const [studioLoading, setStudioLoading] = React.useState(false);
  const [studioLoadingMore, setStudioLoadingMore] = React.useState(false);
  const [previewItem, setPreviewItem] = React.useState<MediaItem | null>(null);
  const studioReqRef = React.useRef(0);

  React.useEffect(() => {
    if (initialTrending.length > 0 || topAllTime.length > 0) return;
    let cancelled = false;
    setLoadingFallback(true);

    getAnimeHubData(initialYear, ["MAPPA"])
      .then((data) => {
        if (cancelled) return;
        if (
          data.trendingAnime.length > 0 ||
          data.topAllTime.length > 0 ||
          data.animeMovies.length > 0
        ) {
          setHubData(data);
          const mappaItems = data.studioMap["MAPPA"] || [];
          if (mappaItems.length > 0) {
            setStudioCache((prev) => ({
              ...prev,
              MAPPA: prev.MAPPA || {
                items: mappaItems,
                page: 1,
                hasNextPage: mappaItems.length >= 12,
              },
            }));
          }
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

  const handleSelectStudio = async (studio: string) => {
    setSelectedStudio(studio);
    const existing = studioCache[studio];
    if (existing && existing.items.length > 0) {
      studioReqRef.current += 1;
      setStudioLoading(false);
      setStudioLoadingMore(false);
      return;
    }

    const reqId = ++studioReqRef.current;
    setStudioLoading(true);
    setStudioLoadingMore(false);

    try {
      const res = await getAnimeByStudioPage(studio, 1, 12);
      if (studioReqRef.current !== reqId) return;
      setStudioCache((prev) => ({
        ...prev,
        [studio]: {
          items: res.items,
          page: 1,
          hasNextPage: res.hasNextPage,
        },
      }));
    } catch {
      // Leave empty state on transient error
    } finally {
      if (studioReqRef.current === reqId) {
        setStudioLoading(false);
      }
    }
  };

  const handleLoadMoreStudio = async () => {
    const current = studioCache[selectedStudio];
    if (!current || !current.hasNextPage || studioLoadingMore) return;

    const targetStudio = selectedStudio;
    const nextPage = current.page + 1;
    const reqId = ++studioReqRef.current;
    setStudioLoadingMore(true);

    try {
      const res = await getAnimeByStudioPage(targetStudio, nextPage, 12);
      if (studioReqRef.current !== reqId) return;
      setStudioCache((prev) => {
        const entry = prev[targetStudio];
        const existingKeys = new Set((entry?.items || []).map((i) => i.key));
        const merged = [
          ...(entry?.items || []),
          ...res.items.filter((i) => !existingKeys.has(i.key)),
        ];
        return {
          ...prev,
          [targetStudio]: {
            items: merged,
            page: nextPage,
            hasNextPage: res.hasNextPage,
          },
        };
      });
    } catch {
      // Keep already loaded items
    } finally {
      if (studioReqRef.current === reqId) {
        setStudioLoadingMore(false);
      }
    }
  };

  const currentStudioEntry = studioCache[selectedStudio];
  const studioItems = currentStudioEntry?.items || [];
  const visibleStudios = showAllStudios ? ALL_STUDIOS : TOP_STUDIOS;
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
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-lg font-semibold tracking-tight text-[#FAFAFA] sm:text-xl">
              Explore by Studio
            </h2>
            <span className="text-xs text-[#A1A1AA] tabular-nums">
              {ALL_STUDIOS.length} Studios
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            {visibleStudios.map((studio) => {
              const active = studio === selectedStudio;
              return (
                <button
                  key={studio}
                  type="button"
                  onClick={() => void handleSelectStudio(studio)}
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

            <button
              type="button"
              onClick={() => setShowAllStudios((prev) => !prev)}
              aria-expanded={showAllStudios}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-white/15 bg-[#1E1E24] px-4 py-2 text-xs font-medium text-[#FAFAFA] transition-colors hover:bg-white/10 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF]"
            >
              <span>
                {showAllStudios
                  ? "Show Less"
                  : `More Studios (+${MORE_STUDIOS.length})`}
              </span>
              {showAllStudios ? (
                <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {studioLoading ||
        (loadingFallback && studioItems.length === 0 && selectedStudio === "MAPPA") ? (
          <div
            aria-busy="true"
            aria-label={`Loading ${selectedStudio} catalog`}
            className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6"
          >
            {Array.from({ length: 6 }).map((_, idx) => (
              <MediaCard key={idx} loading />
            ))}
          </div>
        ) : studioItems.length > 0 ? (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
              {studioItems.map((item) => (
                <MediaCard
                  key={item.key}
                  item={item}
                  onQuickPreview={setPreviewItem}
                />
              ))}
            </div>

            {currentStudioEntry?.hasNextPage && (
              <div className="flex justify-center">
                <Button
                  type="button"
                  variant="secondary"
                  disabled={studioLoadingMore}
                  onClick={() => void handleLoadMoreStudio()}
                  className="min-w-[180px]"
                >
                  {studioLoadingMore && (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  )}
                  {studioLoadingMore
                    ? "Loading..."
                    : `Load More ${selectedStudio}`}
                </Button>
              </div>
            )}
          </div>
        ) : (
          <div className="rounded-xl border border-white/[0.08] bg-[#121215] p-6 text-sm text-[#A1A1AA]">
            No titles found for {selectedStudio} right now.
          </div>
        )}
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
