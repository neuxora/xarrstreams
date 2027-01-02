import Link from "@/components/ui/link";
import { useI18n } from "@/components/layout/LanguageProvider";
import type { CollectionSummary, MediaItem } from "@/types/media";

interface CollectionSagaCardProps {
  collection: CollectionSummary;
  parts: MediaItem[];
  currentMovieId: number;
  /** Dipanggil saat judul disorot, supaya latar halaman ikut berganti. */
  onPreview?: (backdropUrl: string | null) => void;
}

export function CollectionSagaCard({
  collection,
  parts,
  currentMovieId,
  onPreview,
}: CollectionSagaCardProps) {
  const { t } = useI18n();
  return (
    <>
      <ol className="sg">
        {parts.map((part) => {
          const isCurrent = part.id === currentMovieId;
          return (
            <li key={part.key}>
              <Link
                href={`/watch/movie/${part.id}`}
                aria-current={isCurrent || undefined}
                onMouseEnter={() => onPreview?.(part.backdropUrl)}
                onFocus={() => onPreview?.(part.backdropUrl)}
              >
                <i>
                  {part.posterUrl && (
                    <img src={part.posterUrl} alt="" loading="lazy" />
                  )}
                </i>
                <span>
                  <b>{part.title}</b>
                  <span className="facts dim num">
                    <span>{part.year || "TBA"}</span>
                    {isCurrent && <span>{t.watch.nowWatching}</span>}
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
      <Link href={`/collection/${collection.id}`} className="lnk mt-4">
        {t.watch.fullSaga}
      </Link>
    </>
  );
}
