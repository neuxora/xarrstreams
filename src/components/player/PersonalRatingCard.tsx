"use client";

import * as React from "react";
import { NotebookPen, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/components/layout/LanguageProvider";
import {
  awardLocalXp,
  deleteDiaryEntry,
  getDiaryEntry,
  saveDiaryEntry,
  STORAGE_SYNC_EVENT,
} from "@/lib/storage";
import { cn } from "@/lib/utils";
import type { MediaType } from "@/types/media";

interface PersonalRatingCardProps {
  mediaKey: string;
  id: number;
  mediaType: MediaType;
  title: string;
  posterUrl: string | null;
  year: string;
}

export function PersonalRatingCard({
  mediaKey,
  id,
  mediaType,
  title,
  posterUrl,
  year,
}: PersonalRatingCardProps) {
  const { t } = useI18n();
  const [rating, setRating] = React.useState(0);
  const [note, setNote] = React.useState("");
  const [hasSaved, setHasSaved] = React.useState(false);

  React.useEffect(() => {
    const sync = () => {
      const existing = getDiaryEntry(mediaKey);
      if (existing) {
        setRating(existing.rating);
        setNote(existing.note);
        setHasSaved(true);
      } else {
        setRating(0);
        setNote("");
        setHasSaved(false);
      }
    };
    sync();
    window.addEventListener(STORAGE_SYNC_EVENT, sync);
    return () => window.removeEventListener(STORAGE_SYNC_EVENT, sync);
  }, [mediaKey]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (rating < 1 || rating > 5) {
      toast.error(t.watch.personalRatingError);
      return;
    }
    const isFirstSave = !getDiaryEntry(mediaKey);
    saveDiaryEntry({
      key: mediaKey,
      id,
      mediaType,
      title,
      posterPath: posterUrl,
      year,
      rating,
      note,
    });
    setHasSaved(true);

    if (isFirstSave) {
      const xpRes = awardLocalXp("diary_entry", title);
      void fetch("/api/xp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventType: "diary_entry",
          label: title,
          clientBadges: xpRes.profile.unlockedBadges,
        }),
      }).catch(() => {});
      toast.success(
        `Saved "${title}" (${rating}/5) · +${xpRes.awarded + xpRes.streakBonus} XP`
      );
    } else {
      toast.success(`Saved "${title}" (${rating}/5) to your Watch Diary.`);
    }
  };

  const handleClear = () => {
    deleteDiaryEntry(mediaKey);
    setRating(0);
    setNote("");
    setHasSaved(false);
    toast.success(`Removed "${title}" from your Watch Diary.`);
  };

  return (
    <section
      aria-label="Personal rating and watch diary"
      className="mx-auto max-w-6xl rounded-2xl border border-white/[0.08] bg-[#121215] p-5"
    >
      <form onSubmit={handleSave} className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <NotebookPen
              className="h-4 w-4 text-[#E11D48]"
              aria-hidden="true"
            />
            <h2 className="font-display text-lg font-semibold text-[#FAFAFA]">
              {t.watch.personalRatingTitle}
            </h2>
          </div>

          <div
            role="group"
            aria-label="Rate this title from 1 to 5 stars"
            className="flex items-center gap-1"
          >
            {[1, 2, 3, 4, 5].map((starValue) => {
              const active = starValue <= rating;
              return (
                <button
                  key={starValue}
                  type="button"
                  onClick={() => setRating(starValue)}
                  aria-label={`Rate ${starValue} ${starValue === 1 ? "star" : "stars"}`}
                  aria-pressed={active}
                  className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-white/[0.06] bg-[#09090B]/70 transition-colors hover:bg-[#1E1E24] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF]"
                >
                  <Star
                    className={cn(
                      "h-4 w-4 transition-colors",
                      active
                        ? "fill-[#FACC15] text-[#FACC15]"
                        : "text-[#A1A1AA]"
                    )}
                  />
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <input
            type="text"
            maxLength={280}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={t.watch.personalRatingPlaceholder}
            aria-label={t.watch.personalRatingTitle}
            className="h-10 flex-1 rounded-xl border border-white/[0.1] bg-[#09090B] px-3.5 text-sm text-[#FAFAFA] placeholder:text-[#A1A1AA] focus:outline-none focus:ring-2 focus:ring-[#F7F4EF]"
          />

          <div className="flex items-center gap-2">
            <Button type="submit" size="sm" className="h-10">
              {hasSaved ? t.watch.personalRatingUpdate : t.watch.personalRatingSave}
            </Button>

            {hasSaved && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={handleClear}
                aria-label={t.watch.personalRatingClear}
                className="h-10"
              >
                <Trash2 className="h-4 w-4 text-[#FDA4AF]" />
                {t.watch.personalRatingClear}
              </Button>
            )}
          </div>
        </div>
      </form>
    </section>
  );
}
