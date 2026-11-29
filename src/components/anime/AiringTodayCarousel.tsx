"use client";

import * as React from "react";
import Link from "next/link";
import useEmblaCarousel from "embla-carousel-react";
import { ChevronLeft, ChevronRight, Clock, Film, Play, Star } from "lucide-react";
import { useI18n } from "@/components/layout/LanguageProvider";
import { cn } from "@/lib/utils";
import type { AiringScheduleItem } from "@/types/media";

function formatCountdown(seconds: number): string {
  if (seconds <= 0) return "Airing now";
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (days > 0) return `${days}d ${hours}h`;
  return `${hours}h ${minutes}m`;
}

interface AiringTodayCarouselProps {
  items: AiringScheduleItem[];
}

export function AiringTodayCarousel({ items }: AiringTodayCarouselProps) {
  const { t } = useI18n();
  const [nowEpoch, setNowEpoch] = React.useState<number | null>(null);
  const [dayFilter, setDayFilter] = React.useState<"today" | "tomorrow">("today");
  const [canScrollPrev, setCanScrollPrev] = React.useState(false);
  const [canScrollNext, setCanScrollNext] = React.useState(false);
  const [airingEmblaRef, airingEmblaApi] = useEmblaCarousel({
    dragFree: true,
    containScroll: "trimSnaps",
    align: "start",
  });

  // SSR-safe countdown & local day split: compute only after mount
  React.useEffect(() => {
    setNowEpoch(Math.floor(Date.now() / 1000));
    const interval = window.setInterval(() => {
      setNowEpoch(Math.floor(Date.now() / 1000));
    }, 60_000);
    return () => window.clearInterval(interval);
  }, []);

  const { todayItems, tomorrowItems } = React.useMemo(() => {
    if (nowEpoch === null) {
      return { todayItems: items, tomorrowItems: [] as AiringScheduleItem[] };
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
      todayItems: items.filter((item) => item.airingAt < startOfTomorrow),
      tomorrowItems: items.filter(
        (item) =>
          item.airingAt >= startOfTomorrow && item.airingAt < startOfDayAfter
      ),
    };
  }, [items, nowEpoch]);

  const filteredAiring =
    nowEpoch === null
      ? items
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

  if (items.length === 0) return null;

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-8">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2.5">
            <span
              aria-hidden="true"
              className="h-2.5 w-2.5 rounded-full bg-[#E11D48]"
            />
            <h2 className="font-display text-lg font-semibold tracking-tight text-[#FAFAFA] sm:text-xl">
              {t.anime.airingToday}
            </h2>
          </div>

          <div
            role="group"
            aria-label="Filter broadcast schedule"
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
              {t.anime.today}
              {nowEpoch !== null ? ` (${todayItems.length})` : ""}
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
              {t.anime.tomorrow}
              {nowEpoch !== null ? ` (${tomorrowItems.length})` : ""}
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="hidden text-xs text-[#A1A1AA] sm:inline">
            {t.anime.liveSchedule}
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
            {t.anime.noSchedule}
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
                    prefetch={false}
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
  );
}
