import * as React from "react";
import { useI18n } from "@/components/layout/LanguageProvider";
import { cn } from "@/lib/utils";
import type { MediaReview } from "@/types/media";

interface ReviewsSectionProps {
  reviews: MediaReview[];
}

export function ReviewsSection({ reviews }: ReviewsSectionProps) {
  const { t } = useI18n();
  const [expandedIds, setExpandedIds] = React.useState<Record<string, boolean>>(
    {}
  );

  if (reviews.length === 0) return null;

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <ul className="rl" aria-label={t.watch.communityReviewsTitle}>
      {reviews.map((rev) => {
        const mentionsSpoiler = /\bspoiler/i.test(rev.content);
        const needsCollapse = rev.content.length > 220 || mentionsSpoiler;
        const isExpanded = Boolean(expandedIds[rev.id]);

        return (
          <li key={rev.id}>
            <span className="face" aria-hidden="true">
              {rev.avatarUrl ? (
                <img src={rev.avatarUrl} alt="" loading="lazy" />
              ) : (
                rev.author.trim().charAt(0).toUpperCase() || "V"
              )}
            </span>
            <p className="min-w-0">
              <b>{rev.author}</b>
              <br />
              <small className="dim num">{rev.createdAt}</small>
            </p>
            {rev.rating !== null && rev.rating > 0 && (
              <em className="num" aria-label={`${rev.rating}/10`}>
                {rev.rating}
              </em>
            )}
            <div className="bd">
              <p
                className={cn(
                  "txt",
                  needsCollapse && !isExpanded && "line-clamp-4",
                  mentionsSpoiler && !isExpanded && "spoil"
                )}
                aria-hidden={(mentionsSpoiler && !isExpanded) || undefined}
              >
                {rev.content
                  .replace(/\*\*([^*]+)\*\*/g, "$1")
                  .replace(/\*([^*]+)\*/g, "$1")
                  .replace(/_([^_]+)_/g, "$1")}
              </p>
              {needsCollapse && (
                <button
                  type="button"
                  className="lnk mr-5"
                  aria-expanded={isExpanded}
                  onClick={() => toggleExpand(rev.id)}
                >
                  {isExpanded
                    ? t.watch.hideFullReview
                    : mentionsSpoiler
                      ? t.watch.revealSpoilerReview
                      : t.watch.readFullReview}
                </button>
              )}
              {rev.url && (
                <a
                  href={rev.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="lnk"
                >
                  {t.watch.reviewSource}
                </a>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
