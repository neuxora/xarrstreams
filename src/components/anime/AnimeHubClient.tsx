"use client";

import * as React from "react";
import Link from "next/link";
import useEmblaCarousel from "embla-carousel-react";
import { Film, Play, Star } from "lucide-react";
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
  const [airingEmblaRef] = useEmblaCarousel({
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
      {/* Airing Today 16:9 Carousel with Live Dot & Countdown */}
      {airingToday.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between px-4 sm:px-8">
            <div className="flex items-center gap-2.5">
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 rounded-full bg-[#E11D48]"
              />
              <h2 className="font-display text-lg font-semibold tracking-tight text-[#FAFAFA] sm:text-xl">
                Airing Today
              </h2>
            </div>
            <span className="text-xs text-[#A1A1AA]">Live AniList Schedule</span>
          </div>

          <div ref={airingEmblaRef} className="overflow-hidden px-4 sm:px-8">
            <div className="flex gap-4">
              {airingToday.map((item) => {
                const remaining =
                  nowEpoch !== null
                    ? item.airingAt - nowEpoch
                    : item.timeUntilAiring;

                return (
                  <Link
                    key={`${item.id}-${item.episode}`}
                    href={`/watch/anime/${item.id}/${Math.max(1, item.episode - 1)}`}
                    className="group min-w-[260px] max-w-[260px] shrink-0 overflow-hidden rounded-xl border border-white/[0.08] bg-[#121215] sm:min-w-[300px] sm:max-w-[300px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF]"
                  >
                    <div className="relative aspect-video w-full overflow-hidden bg-[#1E1E24]">
                      {item.posterUrl ? (
                        <img
                          src={item.posterUrl}
                          alt={item.title}
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center">
                          <Film className="h-7 w-7 text-[#A1A1AA]" />
                        </div>
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
                      <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-xs tabular-nums">
                        <span className="rounded-full bg-[#09090B]/85 px-2.5 py-1 font-medium text-[#FAFAFA] border border-white/10">
                          {nowEpoch !== null
                            ? `Ep ${item.episode} dalam ${formatCountdown(remaining)}`
                            : `Episode ${item.episode}`}
                        </span>
                        <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#F7F4EF] text-[#09090B]">
                          <Play className="h-3.5 w-3.5 fill-current" />
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 p-3">
                      <p className="truncate text-sm font-medium text-[#FAFAFA]">
                        {item.title}
                      </p>
                      {item.rating > 0 && (
                        <span className="inline-flex shrink-0 items-center gap-1 text-xs text-[#FACC15] tabular-nums">
                          <Star className="h-3 w-3 fill-[#FACC15]" />
                          {item.rating}
                        </span>
                      )}
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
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
