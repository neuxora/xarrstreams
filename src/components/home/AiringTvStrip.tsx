"use client";

import Link from "next/link";
import { CalendarClock, ChevronRight, Star, Tv } from "lucide-react";
import { useI18n } from "@/components/layout/LanguageProvider";
import { buildWatchHref } from "@/lib/urls";
import type { UpcomingMediaItem } from "@/types/media";

interface AiringTvStripProps {
  items: UpcomingMediaItem[];
}

export function AiringTvStrip({ items }: AiringTvStripProps) {
  const { locale } = useI18n();
  if (items.length === 0) return null;

  return (
    <section
      aria-label={
        locale === "id"
          ? "Serial TV sedang tayang"
          : "Airing and upcoming TV series"
      }
      className="space-y-4 px-4 sm:px-8"
    >
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <CalendarClock
            className="h-4 w-4 text-[#E11D48]"
            aria-hidden="true"
          />
          <h2 className="font-display text-lg font-semibold tracking-tight text-[#FAFAFA] sm:text-xl">
            {locale === "id"
              ? "Serial TV Sedang Tayang"
              : "Airing & Upcoming TV"}
          </h2>
        </div>

        <Link
          href="/upcoming"
          prefetch={false}
          className="inline-flex items-center gap-1 text-xs font-medium text-[#A1A1AA] transition-colors hover:text-[#FAFAFA]"
        >
          {locale === "id" ? "Kalender Rilis" : "Release Calendar"}
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        {items.slice(0, 8).map((item) => {
          const thumb = item.backdropUrl || item.posterUrl;
          return (
            <Link
              key={item.key}
              href={buildWatchHref({
                mediaType: "tv",
                id: item.id,
                season: 1,
                episode: 1,
              })}
              prefetch={false}
              className="group overflow-hidden rounded-2xl border border-white/[0.08] bg-[#121215] transition-colors hover:border-white/25 hover:bg-[#17171B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF]"
            >
              <div className="relative aspect-video w-full overflow-hidden bg-[#1E1E24]">
                {thumb ? (
                  <img
                    src={thumb}
                    alt={item.title}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center">
                    <Tv className="h-6 w-6 text-[#A1A1AA]" aria-hidden="true" />
                  </div>
                )}

                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#09090B]/90 via-black/20 to-transparent"
                />

                {item.releaseDate && (
                  <span className="absolute left-2.5 top-2.5 rounded-full border border-white/15 bg-[#09090B]/85 px-2.5 py-0.5 text-[11px] font-medium text-[#F7F4EF] backdrop-blur-sm tabular-nums">
                    {item.releaseDate}
                  </span>
                )}

                {item.rating > 0 && (
                  <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full border border-white/15 bg-[#09090B]/85 px-2 py-0.5 text-[11px] font-semibold text-[#FACC15] backdrop-blur-sm tabular-nums">
                    <Star className="h-3 w-3 fill-[#FACC15]" aria-hidden="true" />
                    {item.rating}
                  </span>
                )}

                <div className="absolute inset-x-3 bottom-2.5">
                  <p className="truncate font-display text-sm font-semibold text-[#FAFAFA]">
                    {item.title}
                  </p>
                  <p className="truncate text-[11px] text-[#D4D4D8]">
                    {item.genres.slice(0, 2).join(" · ") || "TV Series"}
                  </p>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
