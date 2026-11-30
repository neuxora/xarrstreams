"use client";

import * as React from "react";
import { Bookmark, Clock, Film, Star } from "lucide-react";
import {
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useI18n } from "@/components/layout/LanguageProvider";
import type {
  MyListItem,
  WatchDiaryEntry,
  WatchProgressItem,
} from "@/types/media";

interface WatchStatsChartProps {
  myList: MyListItem[];
  progressList: WatchProgressItem[];
  diaryEntries?: WatchDiaryEntry[];
  watchedEpisodeCount?: number;
}

const CHART_COLORS = ["#F7F4EF", "#A1A1AA", "#E11D48"];

function formatWatchDuration(totalSeconds: number): string {
  const totalMinutes = Math.max(0, Math.round(totalSeconds / 60));
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  if (hours > 0) return `${hours}h ${mins}m`;
  return `${mins}m`;
}

export function WatchStatsChart({
  myList,
  progressList,
  diaryEntries = [],
  watchedEpisodeCount = 0,
}: WatchStatsChartProps) {
  const { t } = useI18n();
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div className="h-72 rounded-2xl border border-white/[0.08] bg-[#121215]" />
    );
  }

  const totalWatchSec = progressList.reduce(
    (sum, item) => sum + Math.max(0, item.currentTime || 0),
    0
  );
  const ratedEntries = diaryEntries.filter((entry) => entry.rating > 0);
  const avgRating =
    ratedEntries.length > 0
      ? (
          ratedEntries.reduce((sum, entry) => sum + entry.rating, 0) /
          ratedEntries.length
        ).toFixed(1)
      : "—";

  const typeCounts = [
    {
      name: t.stats.movies,
      value: myList.filter((i) => i.mediaType === "movie").length,
    },
    {
      name: t.stats.tvShows,
      value: myList.filter((i) => i.mediaType === "tv").length,
    },
    {
      name: t.stats.anime,
      value: myList.filter((i) => i.mediaType === "anime").length,
    },
  ];

  const genreMap = new Map<string, number>();
  for (const item of myList) {
    for (const g of item.genres || []) {
      genreMap.set(g, (genreMap.get(g) || 0) + 1);
    }
  }
  const genreData = Array.from(genreMap.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([name, count]) => ({ name, count }));

  const hasSaved = myList.length > 0;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-white/[0.08] bg-[#121215] p-5">
          <div className="flex items-center gap-2 text-xs text-[#A1A1AA]">
            <Clock className="h-3.5 w-3.5 text-[#E11D48]" aria-hidden="true" />
            <span>{t.stats.totalWatchTime}</span>
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-[#FAFAFA] tabular-nums">
            {formatWatchDuration(totalWatchSec)}
          </p>
        </div>

        <div className="rounded-2xl border border-white/[0.08] bg-[#121215] p-5">
          <div className="flex items-center gap-2 text-xs text-[#A1A1AA]">
            <Bookmark className="h-3.5 w-3.5 text-[#F7F4EF]" aria-hidden="true" />
            <span>{t.stats.savedTitles}</span>
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-[#FAFAFA] tabular-nums">
            {myList.length}
          </p>
        </div>

        <div className="rounded-2xl border border-white/[0.08] bg-[#121215] p-5">
          <div className="flex items-center gap-2 text-xs text-[#A1A1AA]">
            <Film className="h-3.5 w-3.5 text-[#34D399]" aria-hidden="true" />
            <span>{t.stats.completedEpisodes}</span>
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-[#FAFAFA] tabular-nums">
            {watchedEpisodeCount}
          </p>
        </div>

        <div className="rounded-2xl border border-white/[0.08] bg-[#121215] p-5">
          <div className="flex items-center gap-2 text-xs text-[#A1A1AA]">
            <Star className="h-3.5 w-3.5 text-[#FACC15]" aria-hidden="true" />
            <span>{t.stats.avgRating}</span>
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-[#FAFAFA] tabular-nums">
            {avgRating === "—" ? avgRating : `${avgRating}/5`}
          </p>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-white/[0.08] bg-[#121215] p-6">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-display text-base font-semibold text-[#FAFAFA]">
              {t.stats.collectionSplit}
            </h3>
            <span className="text-xs text-[#A1A1AA] tabular-nums">
              {myList.length} {t.stats.savedLabel} · {progressList.length}{" "}
              {t.stats.watchedLabel}
            </span>
          </div>

          {hasSaved ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={typeCounts}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={56}
                    outerRadius={86}
                    paddingAngle={4}
                    stroke="none"
                  >
                    {typeCounts.map((_, idx) => (
                      <Cell
                        key={idx}
                        fill={CHART_COLORS[idx % CHART_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#1E1E24",
                      border: "1px solid rgba(255,255,255,0.1)",
                      borderRadius: "10px",
                      color: "#FAFAFA",
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="flex h-64 items-center justify-center text-sm text-[#A1A1AA]">
              {t.stats.emptySplit}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-white/[0.08] bg-[#121215] p-6">
          <h3 className="mb-4 font-display text-base font-semibold text-[#FAFAFA]">
            {t.stats.topGenres}
          </h3>
          {genreData.length > 0 ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={genreData} layout="vertical" margin={{ left: 16 }}>
                  <XAxis type="number" hide />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={90}
                    tick={{ fill: "#A1A1AA", fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#1E1E24",
                      border: "1px solid rgba(255,255,255,0.1)",
                      borderRadius: "10px",
                      color: "#FAFAFA",
                    }}
                  />
                  <Bar dataKey="count" fill="#E11D48" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="flex h-64 items-center justify-center text-sm text-[#A1A1AA]">
              {t.stats.emptyGenres}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
