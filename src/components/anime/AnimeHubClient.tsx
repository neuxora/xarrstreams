"use client";

import * as React from "react";
import Link from "next/link";
import useEmblaCarousel from "embla-carousel-react";
import { ChevronLeft, ChevronRight, Clock, Film, Play, Star } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { MediaCarousel } from "@/components/home/MediaCarousel";
import { MediaCard } from "@/components/media/MediaCard";
import { QuickPreviewSheet } from "@/components/media/QuickPreviewSheet";
import { cn } from "@/lib/utils";
import type { AiringScheduleItem, MediaItem } from "@/types/media";
import type { AnimeSeason } from "@/lib/anilist";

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

function formatCountdown(seconds: number): string {
  if (seconds <= 0) return "Airing now";
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (days > 0) return `${days}d ${hours}h`;
  return `${hours}j ${minutes}m`;
}

interface AnimeHubClientProps {
  airingToday: AiringScheduleItem[];
  initialSeason: AnimeSeason;
  initialYear: number;
  seasonalByTab: Record<AnimeSeason, MediaItem[]>;
  studioMap: Record<string, MediaItem[]>;
  topAllTime: MediaItem[];
  animeMovies: MediaItem[];
}

export function AnimeHubClient({
  airingToday,
  initialSeason,
  initialYear,
  seasonalByTab,
  studioMap,
  topAllTime,
  animeMovies,
}: AnimeHubClientProps) {
  const [selectedSeason, setSelectedSeason] =
    React.useState<AnimeSeason>(initialSeason);
  const [selectedYear, setSelectedYear] = React.useState<string>(
    String(initialYear)
  );
  const [selectedStudio, setSelectedStudio] = React.useState<string>("MAPPA");
  const [previewItem, setPreviewItem] = React.useState<MediaItem | null>(null);
  const [nowEpoch, setNowEpoch] = React.useState<number | null>(null);
  const [dayFilter, setDayFilter] = React.useState<"today" | "tomorrow">("today");
  const [canScrollPrev, setCanScrollPrev] = React.useState(false);
  const [canScrollNext, setCanScrollNext] = React.useState(false);
  const [airingEmblaRef, airingEmblaApi] = useEmblaCarousel({
    dragFree: true,
    containScroll: "trimSnaps",
    align: "start",
  });

  // SSR-safe countdown timer: compute only after mount
  React.useEffect(() => {
    setNowEpoch(Math.floor(Date.now() / 1000));
    const interval = window.setInterval(() => {
      setNowEpoch(Math.floor(Date.now() / 1000));
    }, 60_000);
    return () => window.clearInterval(interval);
  }, []);

  const { todayItems, tomorrowItems } = React.useMemo(() => {
    if (nowEpoch === null) {
      return { todayItems: airingToday, tomorrowItems: [] as AiringScheduleItem[] };
    }
    const nowDate = new Date(nowEpoch * 1000);
    const startOfTomorrow =
      new Date(
        nowDate.getFullYear(),
        nowDate.getMonth(),
        nowDate.getDate() + 1
      ).getTime() / 1000;
    const startOfDayAfter = startOfTomorrow + 86400;

    return {
      todayItems: airingToday.filter((item) => item.airingAt < startOfTomorrow),
      tomorrowItems: airingToday.filter(
        (item) =>
          item.airingAt >= startOfTomorrow && item.airingAt < startOfDayAfter
      ),
    };
  }, [airingToday, nowEpoch]);

  const filteredAiring =
    nowEpoch === null
      ? airingToday
      : dayFilter === "today"
        ? todayItems
        : tomorrowItems;

  React.useEffect(() => {
    if (!airingEmblaApi) return;

    const updateScrollState = () => {
      setCanScrollPrev(airingEmblaApi.canScrollPrev());
      setCanScrollNext(airingEmblaApi.canScrollNext());
    };

    updateScrollState();
    airingEmblaApi.on("select", updateScrollState);
    airingEmblaApi.on("reInit", updateScrollState);

    return () => {
      airingEmblaApi.off("select", updateScrollState);
      airingEmblaApi.off("reInit", updateScrollState);
    };
  }, [airingEmblaApi]);

  React.useEffect(() => {
    if (!airingEmblaApi) return;
    airingEmblaApi.reInit();
    airingEmblaApi.scrollTo(0);
  }, [airingEmblaApi, dayFilter, filteredAiring.length]);

  const studioItems = studioMap[selectedStudio] || [];
  const years = [initialYear, initialYear - 1, initialYear - 2, initialYear - 3];

  const filterByYear = (list: MediaItem[]) => {
    const yr = Number(selectedYear);
    if (yr === initialYear) return list;
    const matched = list.filter((i) => Number(i.year) === yr);
    return matched.length > 0 ? matched : list;
  };

  return (
    <div className="space-y-12">
      {/* Airing Today Broadcast Timeline Carousel */}
      {airingToday.length > 0 && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-8">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2.5">
                <span
                  aria-hidden="true"
                  className="h-2.5 w-2.5 rounded-full bg-[#E11D48]"
                />
                <h2 className="font-display text-lg font-semibold tracking-tight text-[#FAFAFA] sm:text-xl">
                  Airing Today
                </h2>
              </div>

              <div
                role="group"
                aria-label="Filter jadwal tayang"
                className="flex items-center gap-1.5"
              >
                <button
                  type="button"
                  onClick={() => setDayFilter("today")}
                  aria-pressed={dayFilter === "today"}
                  className={cn(
                    "min-h-[36px] rounded-full px-3.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF]",
                    dayFilter === "today"
                      ? "bg-[#F7F4EF] text-[#09090B]"
                      : "bg-white/[0.06] text-[#A1A1AA] hover:bg-white/[0.1] hover:text-[#FAFAFA]"
                  )}
                >
                  Hari Ini{nowEpoch !== null ? ` (${todayItems.length})` : ""}
                </button>
                <button
                  type="button"
                  onClick={() => setDayFilter("tomorrow")}
                  aria-pressed={dayFilter === "tomorrow"}
                  className={cn(
                    "min-h-[36px] rounded-full px-3.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF]",
                    dayFilter === "tomorrow"
                      ? "bg-[#F7F4EF] text-[#09090B]"
                      : "bg-white/[0.06] text-[#A1A1AA] hover:bg-white/[0.1] hover:text-[#FAFAFA]"
                  )}
                >
                  Besok{nowEpoch !== null ? ` (${tomorrowItems.length})` : ""}
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="hidden text-xs text-[#A1A1AA] sm:inline">
                Live AniList Schedule
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => airingEmblaApi?.scrollPrev()}
                  disabled={!canScrollPrev}
                  aria-label="Scroll Airing Today left"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-[#141418] text-[#FAFAFA] transition-colors hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF]"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => airingEmblaApi?.scrollNext()}
                  disabled={!canScrollNext}
                  aria-label="Scroll Airing Today right"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-[#141418] text-[#FAFAFA] transition-colors hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF]"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {filteredAiring.length === 0 ? (
            <div className="px-4 sm:px-8">
              <div className="rounded-2xl border border-white/[0.08] bg-[#121215] px-4 py-6 text-sm text-[#A1A1AA]">
                Belum ada jadwal tayang untuk pilihan hari ini.
              </div>
            </div>
          ) : (
            <div className="relative">
              <div
                ref={airingEmblaRef}
                className="cursor-grab overflow-hidden px-4 active:cursor-grabbing sm:px-8"
              >
                <div className="flex gap-3.5">
                  {filteredAiring.map((item) => {
                    const remaining =
                      nowEpoch !== null
                        ? item.airingAt - nowEpoch
                        : item.timeUntilAiring;
                    const localTimeLabel =
                      nowEpoch !== null
                        ? new Date(item.airingAt * 1000).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                            hour12: false,
                          })
                        : "--:--";

                    return (
                      <Link
                        key={`${item.id}-${item.episode}`}
                        href={`/watch/anime/${item.id}/${Math.max(1, item.episode - 1)}`}
                        draggable={false}
                        className="group min-w-[300px] max-w-[300px] shrink-0 select-none rounded-2xl border border-white/[0.08] bg-[#121215] p-3.5 transition-colors hover:border-white/[0.18] hover:bg-[#17171B] sm:min-w-[340px] sm:max-w-[340px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF]"
                      >
                        <div className="mb-3 flex items-center justify-between gap-2 border-b border-white/[0.06] pb-2.5 text-xs tabular-nums">
                          <span className="inline-flex items-center gap-1.5 font-medium text-[#E4E4E7]">
                            <Clock
                              aria-hidden="true"
                              className="h-3.5 w-3.5 text-[#A1A1AA]"
                            />
                            {localTimeLabel}
                          </span>
                          <span className="rounded-full border border-[#E11D48]/30 bg-[#E11D48]/15 px-2.5 py-0.5 font-medium text-[#FDA4AF]">
                            {nowEpoch !== null
                              ? `Ep ${item.episode} · ${formatCountdown(remaining)}`
                              : `Episode ${item.episode}`}
                          </span>
                        </div>

                        <div className="flex items-center gap-3.5">
                          <div className="aspect-[2/3] w-16 shrink-0 overflow-hidden rounded-lg border border-white/[0.06] bg-[#1E1E24]">
                            {item.posterUrl ? (
                              <img
                                src={item.posterUrl}
                                alt={item.title}
                                loading="lazy"
                                draggable={false}
                                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center">
                                <Film className="h-5 w-5 text-[#A1A1AA]" />
                              </div>
                            )}
                          </div>

                          <div className="min-w-0 flex-1 space-y-1.5">
                            <p className="line-clamp-2 text-sm font-semibold leading-snug text-[#FAFAFA]">
                              {item.title}
                            </p>
                            <div className="flex items-center gap-2.5 text-xs text-[#A1A1AA] tabular-nums">
                              <span>Episode {item.episode}</span>
                              {item.rating > 0 && (
                                <span className="inline-flex items-center gap-1 text-[#FACC15]">
                                  <Star className="h-3 w-3 fill-[#FACC15]" />
                                  {item.rating}
                                </span>
                              )}
                            </div>
                          </div>

                          <span
                            aria-hidden="true"
                            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/[0.08] text-[#FAFAFA] transition-colors group-hover:bg-[#F7F4EF] group-hover:text-[#09090B]"
                          >
                            <Play className="h-3.5 w-3.5 fill-current" />
                          </span>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </section>
      )}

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
            const seasonItems = filterByYear(seasonalByTab[s.value] || []);
            return (
              <TabsContent key={s.value} value={s.value}>
                {seasonItems.length > 0 ? (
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

      <MediaCarousel title="Top All-Time Anime" items={topAllTime} />

      <MediaCarousel title="Anime Movies" items={animeMovies} />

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
  );
}
