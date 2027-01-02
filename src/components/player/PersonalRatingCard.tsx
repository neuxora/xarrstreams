import * as React from "react";
import { Star } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/components/layout/LanguageProvider";
import {
  awardLocalXp,
  deleteDiaryEntry,
  getDiaryEntry,
  saveDiaryEntry,
  STORAGE_SYNC_EVENT,
} from "@/lib/storage";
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
  const { locale, t } = useI18n();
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
    <form onSubmit={handleSave} className="note">
      <h2 className="head">{t.watch.personalRatingTitle}</h2>
      <div
        role="group"
        aria-label="Rate this title from 1 to 5 stars"
        className="stars"
      >
        {[1, 2, 3, 4, 5].map((starValue) => (
          <button
            key={starValue}
            type="button"
            onClick={() => setRating(starValue)}
            aria-label={`Rate ${starValue} ${starValue === 1 ? "star" : "stars"}`}
            aria-pressed={starValue <= rating}
          >
            <Star strokeWidth={1.5} />
          </button>
        ))}
      </div>
      <textarea
        maxLength={280}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder={t.watch.personalRatingPlaceholder}
        aria-label={locale === "id" ? "Catatan tontonan pribadi" : "Private watch diary note"}
      />
      <button type="submit" className="solid">
        {hasSaved ? t.watch.personalRatingUpdate : t.watch.personalRatingSave}
      </button>
      {hasSaved && (
        <button type="button" className="lnk ml-5" onClick={handleClear}>
          {t.watch.personalRatingClear}
        </button>
      )}
    </form>
  );
}
