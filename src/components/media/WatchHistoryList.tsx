"use client";

import * as React from "react";
import Link from "next/link";
import { Clock, Film, Play, Search, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  clearContinueWatching,
  removeContinueWatchingItem,
} from "@/lib/storage";
import type { WatchProgressItem } from "@/types/media";

interface WatchHistoryListProps {
  items: WatchProgressItem[];
  onChange: (next: WatchProgressItem[]) => void;
}

function buildWatchHref(item: WatchProgressItem): string {
  if (item.mediaType === "movie") return `/watch/movie/${item.id}`;
  if (item.mediaType === "tv") {
    return `/watch/tv/${item.id}/${item.season || 1}/${item.episode || 1}`;
  }
  return `/watch/anime/${item.id}/${item.episode || 1}`;
}

export function WatchHistoryList({ items, onChange }: WatchHistoryListProps) {
  const [query, setQuery] = React.useState("");
  const [confirmClear, setConfirmClear] = React.useState(false);
  const [nowMs, setNowMs] = React.useState<number | null>(null);

  React.useEffect(() => {
    setNowMs(Date.now());
  }, []);

  React.useEffect(() => {
    if (!confirmClear) return;
    const t = window.setTimeout(() => setConfirmClear(false), 4000);
    return () => window.clearTimeout(t);
  }, [confirmClear]);

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((item) => item.title.toLowerCase().includes(q));
  }, [items, query]);

  const groups = React.useMemo(() => {
    if (nowMs === null) {
      return [{ label: "Semua Riwayat", entries: filtered }];
    }
    const nowDate = new Date(nowMs);
    const startToday = new Date(
      nowDate.getFullYear(),
      nowDate.getMonth(),
      nowDate.getDate()
    ).getTime();
    const startYesterday = startToday - 86_400_000;

    const today: WatchProgressItem[] = [];
    const yesterday: WatchProgressItem[] = [];
    const earlier: WatchProgressItem[] = [];

    for (const item of filtered) {
      if (item.updatedAt >= startToday) {
        today.push(item);
      } else if (item.updatedAt >= startYesterday) {
        yesterday.push(item);
      } else {
        earlier.push(item);
      }
    }

    return [
      { label: "Hari Ini", entries: today },
      { label: "Kemarin", entries: yesterday },
      { label: "Sebelumnya", entries: earlier },
    ].filter((g) => g.entries.length > 0);
  }, [filtered, nowMs]);

  const handleRemoveOne = (item: WatchProgressItem) => {
    const next = removeContinueWatchingItem(item.key);
    onChange(next);
    void fetch(`/api/progress?key=${encodeURIComponent(item.key)}`, {
      method: "DELETE",
    }).catch(() => {});
    toast.success(`"${item.title}" dihapus dari riwayat.`);
  };

  const handleClearAll = () => {
    if (!confirmClear) {
      setConfirmClear(true);
      return;
    }
    clearContinueWatching();
    onChange([]);
    setConfirmClear(false);
    void fetch("/api/progress?all=1", { method: "DELETE" }).catch(() => {});
    toast.success("Seluruh riwayat tontonan dibersihkan.");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="relative w-full sm:max-w-sm">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A1A1AA]"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari di riwayat tontonan..."
            aria-label="Cari di riwayat tontonan"
            className="h-10 w-full rounded-xl border border-white/[0.1] bg-[#121215] pl-9 pr-3 text-sm text-[#FAFAFA] placeholder:text-[#A1A1AA] focus:outline-none focus:ring-2 focus:ring-[#F7F4EF]"
          />
        </div>

        {items.length > 0 && (
          <Button
            type="button"
            variant={confirmClear ? "default" : "secondary"}
            size="sm"
            onClick={handleClearAll}
            className="h-10 self-start sm:self-auto"
          >
            <Trash2 className="h-4 w-4" />
            {confirmClear ? "Konfirmasi Hapus Semua" : "Hapus Semua Riwayat"}
          </Button>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-white/[0.08] bg-[#121215] p-10 text-center text-sm text-[#A1A1AA]">
          {items.length === 0
            ? "Belum ada riwayat tontonan."
            : "Tidak ada riwayat tontonan yang cocok dengan pencarian."}
        </div>
      ) : (
        <div className="space-y-6">
          {groups.map((group) => (
            <section key={group.label} className="space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#A1A1AA]">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                <h2>{group.label}</h2>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {group.entries.map((item) => {
                  const pct =
                    item.duration > 0
                      ? Math.min(
                          100,
                          Math.round((item.currentTime / item.duration) * 100)
                        )
                      : 0;
                  const subtitle =
                    item.mediaType === "tv"
                      ? `S${item.season || 1} · E${item.episode || 1}`
                      : item.mediaType === "anime"
                      ? `Episode ${item.episode || 1}`
                      : "Movie";

                  return (
                    <div
                      key={item.key}
                      className="group flex items-center gap-3 rounded-2xl border border-white/[0.08] bg-[#121215] p-3"
                    >
                      <Link
                        href={buildWatchHref(item)}
                        className="flex min-w-0 flex-1 items-center gap-3 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF]"
                      >
                        <div className="relative aspect-video w-28 shrink-0 overflow-hidden rounded-lg bg-[#1E1E24]">
                          {item.backdropPath ? (
                            <img
                              src={item.backdropPath}
                              alt={item.title}
                              loading="lazy"
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center">
                              <Film className="h-5 w-5 text-[#A1A1AA]" />
                            </div>
                          )}
                          <span
                            aria-hidden="true"
                            className="absolute inset-0 flex items-center justify-center bg-black/35 opacity-0 transition-opacity group-hover:opacity-100"
                          >
                            <Play className="h-4 w-4 fill-[#F7F4EF] text-[#F7F4EF]" />
                          </span>
                          {pct > 0 && (
                            <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/20">
                              <div
                                className="h-full bg-[#E11D48]"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          )}
                        </div>

                        <div className="min-w-0 flex-1 space-y-1">
                          <p className="truncate text-sm font-semibold text-[#FAFAFA]">
                            {item.title}
                          </p>
                          <p className="text-xs text-[#A1A1AA] tabular-nums">
                            {subtitle}
                            {pct > 0 ? ` · ${pct}%` : ""}
                          </p>
                        </div>
                      </Link>

                      <button
                        type="button"
                        onClick={() => handleRemoveOne(item)}
                        aria-label={`Remove ${item.title} from history`}
                        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#A1A1AA] transition-colors hover:bg-white/10 hover:text-[#FAFAFA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF]"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
