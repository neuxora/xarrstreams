"use client";

import * as React from "react";
import { Sparkles } from "lucide-react";
import { MediaCarousel } from "@/components/home/MediaCarousel";
import {
  getTasteGenres,
  saveTasteGenres,
  STORAGE_SYNC_EVENT,
} from "@/lib/storage";
import { cn } from "@/lib/utils";
import type { MediaItem } from "@/types/media";

const TASTE_OPTIONS = [
  { id: "28", label: "Action" },
  { id: "878", label: "Sci-Fi" },
  { id: "18", label: "Drama" },
  { id: "53", label: "Thriller" },
  { id: "35", label: "Comedy" },
  { id: "16", label: "Animation" },
  { id: "14", label: "Fantasy" },
  { id: "9648", label: "Mystery" },
];

export function TastePickerRow() {
  const [mounted, setMounted] = React.useState(false);
  const [selectedIds, setSelectedIds] = React.useState<string[]>([]);
  const [items, setItems] = React.useState<MediaItem[]>([]);
  const [loading, setLoading] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
    const sync = () => setSelectedIds(getTasteGenres());
    sync();
    window.addEventListener(STORAGE_SYNC_EVENT, sync);
    return () => window.removeEventListener(STORAGE_SYNC_EVENT, sync);
  }, []);

  React.useEffect(() => {
    if (!mounted || selectedIds.length === 0) {
      setItems([]);
      return;
    }
    let cancelled = false;
    setLoading(true);
    fetch(
      `/api/discover?mediaType=movie&genre=${encodeURIComponent(
        selectedIds.join(",")
      )}&sortBy=popularity.desc`
    )
      .then((res) => (res.ok ? res.json() : { results: [] }))
      .then((data: { results?: MediaItem[] }) => {
        if (!cancelled) setItems(data.results || []);
      })
      .catch(() => {
        if (!cancelled) setItems([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [mounted, selectedIds]);

  if (!mounted) return null;

  const toggleGenre = (id: string) => {
    const exists = selectedIds.includes(id);
    const next = exists
      ? selectedIds.filter((item) => item !== id)
      : selectedIds.length >= 3
      ? [...selectedIds.slice(1), id]
      : [...selectedIds, id];
    setSelectedIds(next);
    saveTasteGenres(next);
  };

  const selectedLabels = TASTE_OPTIONS.filter((o) =>
    selectedIds.includes(o.id)
  ).map((o) => o.label);

  return (
    <div className="space-y-6">
      <section className="mx-4 rounded-2xl border border-white/[0.08] bg-[#121215] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] sm:mx-8 sm:p-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#FAFAFA]">
              <Sparkles className="h-4 w-4 text-[#FACC15]" strokeWidth={1.75} />
              <span>Pilih hingga 3 genre favoritmu</span>
            </div>
            <p className="text-xs text-[#A1A1AA]">
              Personalize a transparent shelf tailored to your taste.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {TASTE_OPTIONS.map((opt) => {
              const active = selectedIds.includes(opt.id);
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => toggleGenre(opt.id)}
                  aria-pressed={active}
                  className={cn(
                    "min-h-[40px] rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF]",
                    active
                      ? "bg-[#F7F4EF] text-[#09090B]"
                      : "bg-[#1E1E24] text-[#A1A1AA] border border-white/[0.08] hover:text-[#FAFAFA]"
                  )}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {selectedLabels.length > 0 && (items.length > 0 || loading) && (
        <MediaCarousel
          title={`Karena kamu menyukai ${selectedLabels.join(" & ")}`}
          items={items}
          loading={loading}
        />
      )}
    </div>
  );
}
