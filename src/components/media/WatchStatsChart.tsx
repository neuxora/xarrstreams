"use client";

import * as React from "react";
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
import type { MyListItem, WatchProgressItem } from "@/types/media";

interface WatchStatsChartProps {
  myList: MyListItem[];
  progressList: WatchProgressItem[];
}

const CHART_COLORS = ["#F7F4EF", "#A1A1AA", "#E11D48"];

export function WatchStatsChart({
  myList,
  progressList,
}: WatchStatsChartProps) {
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div className="h-72 rounded-2xl border border-white/[0.08] bg-[#121215]" />
    );
  }

  const typeCounts = [
    {
      name: "Movies",
      value: myList.filter((i) => i.mediaType === "movie").length,
    },
    {
      name: "TV Shows",
      value: myList.filter((i) => i.mediaType === "tv").length,
    },
    {
      name: "Anime",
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
    <div className="grid gap-6 md:grid-cols-2">
      <div className="rounded-2xl border border-white/[0.08] bg-[#121215] p-6">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-display text-base font-semibold text-[#FAFAFA]">
            Collection Split
          </h3>
          <span className="text-xs text-[#A1A1AA] tabular-nums">
            {myList.length} saved · {progressList.length} watched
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
            Add titles to My List to visualize your collection split.
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-white/[0.08] bg-[#121215] p-6">
        <h3 className="mb-4 font-display text-base font-semibold text-[#FAFAFA]">
          Top Genres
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
            Genre distribution appears once titles with genre tags are saved.
          </div>
        )}
      </div>
    </div>
  );
}
