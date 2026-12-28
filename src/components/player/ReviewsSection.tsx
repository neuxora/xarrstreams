"use client";

import * as React from "react";
import { Eye, ExternalLink, MessageSquare, Star } from "lucide-react";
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
    <section
      aria-label="Community reviews"
      className="mx-auto max-w-6xl space-y-4"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <MessageSquare
            className="h-4 w-4 text-[#E11D48]"
            aria-hidden="true"
          />
          <h2 className="font-display text-lg font-semibold text-[#FAFAFA]">
            {t.watch.communityReviewsTitle}
          </h2>
        </div>
        <span className="text-xs text-[#A1A1AA] tabular-nums">
          {reviews.length}{" "}
          {reviews.length === 1 ? t.watch.reviewSingular : t.watch.reviewPlural}
        </span>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {reviews.map((rev) => {
          const isLong = rev.content.length > 220;
          const mentionsSpoiler = /\bspoiler/i.test(rev.content);
          const needsCollapse = isLong || mentionsSpoiler;
          const isExpanded = Boolean(expandedIds[rev.id]);
          const initialLetter = rev.author.trim().charAt(0).toUpperCase() || "V";

          return (
            <article
              key={rev.id}
              className="liquid-glass-subtle flex min-w-0 flex-col justify-between gap-3 overflow-hidden rounded-2xl p-4"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-2.5">
                    {rev.avatarUrl ? (
                      <img
                        src={rev.avatarUrl}
                        alt={rev.author}
                        loading="lazy"
                        className="h-8 w-8 shrink-0 rounded-full border border-white/10 object-cover"
                      />
                    ) : (
                      <span
                        aria-hidden="true"
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/10 bg-[#1E1E24] text-xs font-semibold text-[#F7F4EF]"
                      >
                        {initialLetter}
                      </span>
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-[#FAFAFA]">
                        {rev.author}
                      </p>
                      {rev.createdAt && (
                        <p className="text-[11px] text-[#A1A1AA] tabular-nums">
                          {rev.createdAt}
                        </p>
                      )}
                    </div>
                  </div>

                  {rev.rating !== null && rev.rating > 0 && (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#FACC15]/25 bg-[#FACC15]/10 px-2.5 py-0.5 text-xs font-medium text-[#FACC15] tabular-nums">
                      <Star className="h-3 w-3 fill-[#FACC15]" />
                      {rev.rating}/10
                    </span>
                  )}
                </div>

                <p
                  className={cn(
                    "break-words whitespace-pre-line text-xs leading-relaxed text-[#D4D4D8] sm:text-sm",
                    needsCollapse && !isExpanded && "line-clamp-4",
                    mentionsSpoiler && !isExpanded && "blur-[3px] select-none"
                  )}
                >
                  {rev.content
                    .replace(/\*\*([^*]+)\*\*/g, "$1")
                    .replace(/\*([^*]+)\*/g, "$1")
                    .replace(/_([^_]+)_/g, "$1")}
                </p>
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                {needsCollapse ? (
                  <button
                    type="button"
                    onClick={() => toggleExpand(rev.id)}
                    className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-3 text-xs font-medium text-[#F7F4EF] transition-colors hover:bg-white/[0.1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF]"
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    {isExpanded
                      ? t.watch.hideFullReview
                      : mentionsSpoiler
                      ? t.watch.revealSpoilerReview
                      : t.watch.readFullReview}
                  </button>
                ) : (
                  <span />
                )}

                {rev.url && (
                  <a
                    href={rev.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-[#A1A1AA] transition-colors hover:text-[#FAFAFA]"
                  >
                    {t.watch.reviewSource}
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
