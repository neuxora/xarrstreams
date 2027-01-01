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
import { useI18n } from "@/components/layout/LanguageProvider";
import { MediaCard } from "@/components/media/MediaCard";
import { InfiniteScrollSentinel } from "@/components/media/InfiniteScrollSentinel";
import { QuickPreviewSheet } from "@/components/media/QuickPreviewSheet";
import { Skeleton } from "@/components/ui/skeleton";
import {
  getAnimeByStudioPage,
  getAnimeHubData,
  getSeasonalAnimePage,
  type AnimeFormatFilter,
  type AnimeSeason,
  type AnimeSeasonSort,
} from "@/lib/anilist";
import { getCached, setCached } from "@/lib/memory-cache";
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

interface CachePageEntry {
  items: MediaItem[];
  page: number;
  hasNextPage: boolean;
}

function makeSeasonalKey(
  season: AnimeSeason,
  year: string | number,
  sort: AnimeSeasonSort,
  format: AnimeFormatFilter
): string {
  return `${season}:${year}:${sort}:${format}`;
}

function buildInitialSeasonalCache(
  seasonalByTab: Record<AnimeSeason, MediaItem[]>,
  initialYear: number
): Record<string, CachePageEntry> {
  const cache: Record<string, CachePageEntry> = {};
  for (const s of SEASONS) {
    const items = seasonalByTab[s.value] || [];
    if (items.length > 0) {
      cache[makeSeasonalKey(s.value, initialYear, "POPULARITY_DESC", "ALL")] = {
        items,
        page: 1,
        hasNextPage: items.length >= 12,
      };
    }
  }
  return cache;
}

function buildInitialStudioCache(
  studioMap: Record<string, MediaItem[]>
): Record<string, CachePageEntry> {
  const cache: Record<string, CachePageEntry> = {};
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

/** Animasi Jepang populer dari TMDB, hanya diminta saat AniList gagal. Tidak pernah melempar galat. */
async function getBackupAnime(): Promise<MediaItem[]> {
  const url = "/api/discover?mediaType=tv&genre=16&country=JP&minRating=7";
  const cached = getCached<MediaItem[]>(url);
  if (cached) return cached;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) return [];
    const { results = [] } = (await res.json()) as { results?: MediaItem[] };
    if (results.length > 0) setCached(url, results, 3600);
    return results;
  } catch {
    return [];
  }
}

function AniListBusy({
  message,
  onRetry,
}: {
  message?: string;
  onRetry: () => void;
}) {
  const { t } = useI18n();
  return (
    <div
      role="status"
      className="flex flex-col items-start gap-4 rounded-xl border border-white/[0.08] bg-[#121215] p-6 text-sm text-[#A1A1AA]"
    >
      <p>{message ?? t.anime.busy}</p>
      <Button type="button" variant="secondary" onClick={onRetry}>
        {t.anime.tryAgain}
      </Button>
    </div>
  );
}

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
  const { t } = useI18n();
  const [hubData, setHubData] = React.useState({
    trendingAnime: initialTrending,
    airingToday,
    seasonalByTab,
    studioMap,
    topAllTime,
    animeMovies,
  });
  const [loadingFallback, setLoadingFallback] = React.useState(false);
  const [hubFailed, setHubFailed] = React.useState(false);
  const [backupItems, setBackupItems] = React.useState<MediaItem[]>([]);
  const [hubAttempt, setHubAttempt] = React.useState(0);
  const [seasonalFailed, setSeasonalFailed] = React.useState(false);
  const [studioFailed, setStudioFailed] = React.useState(false);
  const [selectedSeason, setSelectedSeason] =
    React.useState<AnimeSeason>(initialSeason);
  const [selectedYear, setSelectedYear] = React.useState<string>(
    String(initialYear)
  );
  const [selectedSort, setSelectedSort] =
    React.useState<AnimeSeasonSort>("POPULARITY_DESC");
  const [selectedFormat, setSelectedFormat] =
    React.useState<AnimeFormatFilter>("ALL");
  const [seasonalCache, setSeasonalCache] = React.useState<
    Record<string, CachePageEntry>
  >(() => buildInitialSeasonalCache(seasonalByTab, initialYear));
  const [seasonalLoading, setSeasonalLoading] = React.useState(false);
  const [seasonalLoadingMore, setSeasonalLoadingMore] = React.useState(false);
  const [selectedStudio, setSelectedStudio] = React.useState<string>("MAPPA");
  const [showAllStudios, setShowAllStudios] = React.useState(false);
  const [studioCache, setStudioCache] = React.useState<
    Record<string, CachePageEntry>
  >(() => buildInitialStudioCache(studioMap));
  const [studioLoading, setStudioLoading] = React.useState(false);
  const [studioLoadingMore, setStudioLoadingMore] = React.useState(false);
  const [previewItem, setPreviewItem] = React.useState<MediaItem | null>(null);
  const studioReqRef = React.useRef(0);
  const seasonalReqRef = React.useRef(0);
  const seasonalCacheRef = React.useRef(seasonalCache);
  seasonalCacheRef.current = seasonalCache;

  React.useEffect(() => {
    if (initialTrending.length > 0 || topAllTime.length > 0) return;
    let cancelled = false;
    setLoadingFallback(true);
    setHubFailed(false);

    const showBackup = async () => {
      const items = await getBackupAnime();
      if (cancelled) return;
      setBackupItems(items);
      setHubFailed(true);
    };

    getAnimeHubData(initialYear, ["MAPPA"])
      .then((data) => {
        if (cancelled) return;
        if (
          data.trendingAnime.length > 0 ||
          data.topAllTime.length > 0 ||
          data.animeMovies.length > 0
        ) {
          setHubData(data);
          const seededSeasonal = buildInitialSeasonalCache(
            data.seasonalByTab,
            initialYear
          );
          if (Object.keys(seededSeasonal).length > 0) {
            setSeasonalCache((prev) => ({ ...seededSeasonal, ...prev }));
          }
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
        } else {
          return showBackup();
        }
      })
      .catch(showBackup)
      .finally(() => {
        if (!cancelled) setLoadingFallback(false);
      });

    return () => {
      cancelled = true;
    };
  }, [hubAttempt, initialTrending.length, initialYear, topAllTime.length]);

  const loadSeasonal = async (
    season: AnimeSeason,
    yearStr: string,
    sort: AnimeSeasonSort,
    format: AnimeFormatFilter
  ) => {
    const key = makeSeasonalKey(season, yearStr, sort, format);
    setSeasonalFailed(false);
    if (seasonalCacheRef.current[key]) {
      seasonalReqRef.current += 1;
      setSeasonalLoading(false);
      setSeasonalLoadingMore(false);
      return;
    }

    const reqId = ++seasonalReqRef.current;
    setSeasonalLoading(true);
    setSeasonalLoadingMore(false);

    try {
      const res = await getSeasonalAnimePage({
        season,
        seasonYear: Number(yearStr),
        page: 1,
        perPage: 12,
        sort,
        format,
      });
      if (seasonalReqRef.current !== reqId) return;
      setSeasonalCache((prev) => ({
        ...prev,
        [key]: {
          items: res.items,
          page: 1,
          hasNextPage: res.hasNextPage,
        },
      }));
    } catch {
      if (seasonalReqRef.current === reqId) setSeasonalFailed(true);
    } finally {
      if (seasonalReqRef.current === reqId) {
        setSeasonalLoading(false);
      }
    }
  };

  const handleSeasonalChange = (patch: {
    season?: AnimeSeason;
    year?: string;
    sort?: AnimeSeasonSort;
    format?: AnimeFormatFilter;
  }) => {
    const nextSeason = patch.season ?? selectedSeason;
    const nextYear = patch.year ?? selectedYear;
    const nextSort = patch.sort ?? selectedSort;
    const nextFormat = patch.format ?? selectedFormat;

    if (patch.season) setSelectedSeason(patch.season);
    if (patch.year) setSelectedYear(patch.year);
    if (patch.sort) setSelectedSort(patch.sort);
    if (patch.format) setSelectedFormat(patch.format);

    void loadSeasonal(nextSeason, nextYear, nextSort, nextFormat);
  };

  const handleLoadMoreSeasonal = async () => {
    const key = makeSeasonalKey(
      selectedSeason,
      selectedYear,
      selectedSort,
      selectedFormat
    );
    const current = seasonalCache[key];
    if (!current || !current.hasNextPage || seasonalLoadingMore) return;

    const nextPage = current.page + 1;
    const reqId = ++seasonalReqRef.current;
    setSeasonalLoadingMore(true);

    try {
      const res = await getSeasonalAnimePage({
        season: selectedSeason,
        seasonYear: Number(selectedYear),
        page: nextPage,
        perPage: 12,
        sort: selectedSort,
        format: selectedFormat,
      });
      if (seasonalReqRef.current !== reqId) return;
      setSeasonalCache((prev) => {
        const entry = prev[key];
        const existingKeys = new Set((entry?.items || []).map((i) => i.key));
        const merged = [
          ...(entry?.items || []),
          ...res.items.filter((i) => !existingKeys.has(i.key)),
        ];
        return {
          ...prev,
          [key]: {
            items: merged,
            page: nextPage,
            hasNextPage: res.hasNextPage,
          },
        };
      });
    } catch {
      // Keep already loaded items
    } finally {
      if (seasonalReqRef.current === reqId) {
        setSeasonalLoadingMore(false);
      }
    }
  };

  const handleSelectStudio = async (studio: string) => {
    setSelectedStudio(studio);
    setStudioFailed(false);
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
      if (studioReqRef.current === reqId) setStudioFailed(true);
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
  const years = Array.from(
    { length: Math.max(1, initialYear - 2015 + 1) },
    (_, idx) => initialYear - idx
  );

  const retryHub = () => setHubAttempt((n) => n + 1);

  if (hubFailed && backupItems.length > 0) {
    return (
      <div className="space-y-10 pb-20">
        <HeroBanner items={backupItems.slice(0, 5)} />
        <section className="space-y-5 px-4 sm:px-8">
          <AniListBusy message={t.anime.backupNotice} onRetry={retryHub} />
          <h2 className="font-display text-lg font-semibold tracking-tight text-[#FAFAFA] sm:text-xl">
            {t.anime.backupTitle}
          </h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {backupItems.map((item) => (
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
    );
  }

  if (hubFailed) {
    return (
      <div className="px-4 pb-20 pt-28 sm:px-8">
        <AniListBusy onRetry={retryHub} />
      </div>
    );
  }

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

      {/* Seasonal Anime Tabs + Format/Sort/Year Controls */}
      <section className="space-y-5 px-4 sm:px-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <h2 className="font-display text-lg font-semibold tracking-tight text-[#FAFAFA] sm:text-xl">
            {t.anime.seasonalTitle}
          </h2>
          <div className="flex flex-wrap items-center gap-2.5">
            <Select
              value={selectedFormat}
              onValueChange={(v) =>
                handleSeasonalChange({ format: v as AnimeFormatFilter })
              }
            >
              <SelectTrigger
                aria-label={t.anime.allFormats}
                className="w-[172px]"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">{t.anime.allFormats}</SelectItem>
                <SelectItem value="TV">{t.anime.tvSeries}</SelectItem>
                <SelectItem value="MOVIE">{t.anime.movies}</SelectItem>
                <SelectItem value="ONA">{t.anime.ona}</SelectItem>
              </SelectContent>
            </Select>

            <Select
              value={selectedSort}
              onValueChange={(v) =>
                handleSeasonalChange({ sort: v as AnimeSeasonSort })
              }
            >
              <SelectTrigger
                aria-label={t.anime.mostPopular}
                className="w-[165px]"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="POPULARITY_DESC">
                  {t.anime.mostPopular}
                </SelectItem>
                <SelectItem value="SCORE_DESC">
                  {t.anime.highestRated}
                </SelectItem>
                <SelectItem value="TRENDING_DESC">
                  {t.anime.trending}
                </SelectItem>
              </SelectContent>
            </Select>

            <Select
              value={selectedYear}
              onValueChange={(v) => handleSeasonalChange({ year: v })}
            >
              <SelectTrigger
                aria-label="Select anime year"
                className="w-[110px]"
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
          onValueChange={(v) =>
            handleSeasonalChange({ season: v as AnimeSeason })
          }
        >
          <TabsList className="flex-wrap">
            {SEASONS.map((s) => {
              const seasonLabel =
                s.value === "WINTER"
                  ? t.anime.winter
                  : s.value === "SPRING"
                  ? t.anime.spring
                  : s.value === "SUMMER"
                  ? t.anime.summer
                  : t.anime.fall;
              return (
                <TabsTrigger key={s.value} value={s.value}>
                  {seasonLabel}
                </TabsTrigger>
              );
            })}
          </TabsList>

          {SEASONS.map((s) => {
            const seasonLabel =
              s.value === "WINTER"
                ? t.anime.winter
                : s.value === "SPRING"
                ? t.anime.spring
                : s.value === "SUMMER"
                ? t.anime.summer
                : t.anime.fall;
            const cacheKey = makeSeasonalKey(
              s.value,
              selectedYear,
              selectedSort,
              selectedFormat
            );
            const entry = seasonalCache[cacheKey];
            const seasonItems = entry?.items || [];
            const isLoading =
              (seasonalLoading || loadingFallback) && seasonItems.length === 0;

            return (
              <TabsContent key={s.value} value={s.value}>
                {isLoading ? (
                  <div
                    aria-busy="true"
                    aria-label={`Loading ${seasonLabel} ${selectedYear}`}
                    className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6"
                  >
                    {Array.from({ length: 6 }).map((_, idx) => (
                      <MediaCard key={idx} loading />
                    ))}
                  </div>
                ) : seasonItems.length > 0 ? (
                  <div className="space-y-6">
                    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                      {seasonItems.map((item) => (
                        <MediaCard
                          key={item.key}
                          item={item}
                          onQuickPreview={setPreviewItem}
                        />
                      ))}
                    </div>

                    {entry?.hasNextPage && (
                      <InfiniteScrollSentinel
                        enabled={Boolean(entry?.hasNextPage) && (entry?.page ?? 1) < 3}
                        loading={seasonalLoadingMore}
                        onLoadMore={handleLoadMoreSeasonal}
                        className="flex justify-center"
                      >
                        <Button
                          type="button"
                          variant="secondary"
                          disabled={seasonalLoadingMore}
                          onClick={() => void handleLoadMoreSeasonal()}
                          className="min-w-[180px]"
                        >
                          {seasonalLoadingMore && (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          )}
                          {seasonalLoadingMore
                            ? t.anime.loading
                            : `${t.anime.loadMore} (${seasonLabel} ${selectedYear})`}
                        </Button>
                      </InfiniteScrollSentinel>
                    )}
                  </div>
                ) : seasonalFailed ? (
                  <AniListBusy onRetry={() => handleSeasonalChange({})} />
                ) : (
                  <div className="rounded-xl border border-white/[0.08] bg-[#121215] p-6 text-sm text-[#A1A1AA]">
                    {t.anime.noSeasonal}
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
              {t.anime.exploreByStudio}
            </h2>
            <span className="text-xs text-[#A1A1AA] tabular-nums">
              {ALL_STUDIOS.length} {t.anime.studiosCountSuffix}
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
                  ? t.anime.showLess
                  : `${t.anime.moreStudios} (+${MORE_STUDIOS.length})`}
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
              <InfiniteScrollSentinel
                enabled={Boolean(currentStudioEntry?.hasNextPage)}
                loading={studioLoadingMore}
                onLoadMore={handleLoadMoreStudio}
                className="flex justify-center"
              >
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
                    ? t.anime.loading
                    : `${t.anime.loadMore} (${selectedStudio})`}
                </Button>
              </InfiniteScrollSentinel>
            )}
          </div>
        ) : studioFailed ? (
          <AniListBusy onRetry={() => void handleSelectStudio(selectedStudio)} />
        ) : (
          <div className="rounded-xl border border-white/[0.08] bg-[#121215] p-6 text-sm text-[#A1A1AA]">
            {t.anime.noStudioTitles}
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
