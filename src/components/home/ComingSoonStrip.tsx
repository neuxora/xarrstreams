"use client";

import Link from "next/link";
import { CalendarDays, ChevronRight, Film } from "lucide-react";
import { useI18n } from "@/components/layout/LanguageProvider";
import { buildWatchHref } from "@/lib/urls";
import type { UpcomingMediaItem } from "@/types/media";

interface ComingSoonStripProps {
  items: UpcomingMediaItem[];
}

export function ComingSoonStrip({ items }: ComingSoonStripProps) {
  const { t } = useI18n();
  if (items.length === 0) return null;

  return (
    <section
      aria-label="Coming soon releases"
      className="space-y-4 px-4 sm:px-8"
    >
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <CalendarDays
            className="h-4 w-4 text-[#E11D48]"
            aria-hidden="true"
          />
          <h2 className="font-display text-lg font-semibold tracking-tight text-[#FAFAFA] sm:text-xl">
            {t.home.comingSoon}
          </h2>
        </div>

        <Link
          href="/upcoming"
          prefetch={false}
          className="inline-flex items-center gap-1 text-xs font-medium text-[#A1A1AA] transition-colors hover:text-[#FAFAFA]"
        >
          {t.home.viewCalendar}
          <ChevronRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {items.slice(0, 6).map((item) => (
          <Link
            key={item.key}
            href={buildWatchHref({ mediaType: item.mediaType, id: item.id })}
            prefetch={false}
            className="group overflow-hidden rounded-2xl border border-white/[0.08] bg-[#121215] transition-colors hover:border-white/[0.2] hover:bg-[#17171B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF]"
          >
            <div className="relative aspect-[2/3] w-full overflow-hidden bg-[#1E1E24]">
              {item.posterUrl ? (
                <img
                  src={item.posterUrl}
                  alt={item.title}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center">
                  <Film className="h-6 w-6 text-[#A1A1AA]" />
                </div>
              )}
              {item.releaseDate && (
                <span className="absolute bottom-2 left-2 rounded-full border border-white/10 bg-[#09090B]/90 px-2.5 py-0.5 text-[11px] font-medium text-[#F7F4EF] tabular-nums">
                  {item.releaseDate}
                </span>
              )}
            </div>
            <div className="p-3">
              <p className="truncate text-sm font-medium text-[#FAFAFA]">
                {item.title}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
