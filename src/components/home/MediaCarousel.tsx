"use client";

import * as React from "react";
import useEmblaCarousel from "embla-carousel-react";
import { motion } from "motion/react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { MediaCard } from "@/components/media/MediaCard";
import { QuickPreviewSheet } from "@/components/media/QuickPreviewSheet";
import { useI18n } from "@/components/layout/LanguageProvider";
import { translateShelfTitle } from "@/lib/i18n";
import type { MediaItem } from "@/types/media";

interface MediaCarouselProps {
  title: string;
  items: MediaItem[];
  variant?: "default" | "top10";
  loading?: boolean;
  error?: boolean;
  emptyMessage?: string;
}

export function MediaCarousel({
  title,
  items,
  variant = "default",
  loading = false,
  error = false,
  emptyMessage,
}: MediaCarouselProps) {
  const { locale, t } = useI18n();
  const displayTitle = translateShelfTitle(title, locale);
  const [emblaRef, emblaApi] = useEmblaCarousel({
    dragFree: true,
    containScroll: "trimSnaps",
    align: "start",
  });

  const [previewItem, setPreviewItem] = React.useState<MediaItem | null>(null);

  const scrollPrev = () => emblaApi?.scrollPrev();
  const scrollNext = () => emblaApi?.scrollNext();

  return (
    <motion.section
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.45, ease: "easeOut" }}
      className="group/row relative space-y-4"
    >
      <div className="flex items-center justify-between px-4 sm:px-8">
        <h2 className="font-display text-lg font-semibold tracking-tight text-[#FAFAFA] sm:text-xl">
          {displayTitle}
        </h2>

        {!loading && !error && items.length > 0 && (
          <div className="hidden items-center gap-1.5 opacity-0 transition-opacity group-hover/row:opacity-100 md:flex">
            <button
              type="button"
              onClick={scrollPrev}
              aria-label={`Scroll ${displayTitle} left`}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/[0.1] bg-[#121215]/90 text-[#FAFAFA] hover:bg-[#1E1E24] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF]"
            >
              <ChevronLeft className="h-4 w-4" strokeWidth={1.75} />
            </button>
            <button
              type="button"
              onClick={scrollNext}
              aria-label={`Scroll ${displayTitle} right`}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/[0.1] bg-[#121215]/90 text-[#FAFAFA] hover:bg-[#1E1E24] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF]"
            >
              <ChevronRight className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </div>
        )}
      </div>

      {loading ? (
        <div className="grid grid-cols-2 gap-4 px-4 sm:grid-cols-4 sm:px-8 lg:grid-cols-6">
          {Array.from({ length: 6 }).map((_, idx) => (
            <MediaCard key={idx} loading />
          ))}
        </div>
      ) : error ? (
        <div className="mx-4 rounded-xl border border-white/[0.08] bg-[#121215] p-6 text-sm text-[#A1A1AA] sm:mx-8">
          {t.home.carouselErrorPrefix} {displayTitle} {t.home.carouselErrorSuffix}
        </div>
      ) : items.length === 0 ? (
        <div className="mx-4 rounded-xl border border-white/[0.08] bg-[#121215] p-6 text-sm text-[#A1A1AA] sm:mx-8">
          {emptyMessage || t.home.carouselEmpty}
        </div>
      ) : (
        <div className="relative">
          <div ref={emblaRef} className="overflow-hidden px-4 sm:px-8">
            <div className="flex gap-4">
              {(variant === "top10" ? items.slice(0, 10) : items).map(
                (item, idx) => (
                  <div
                    key={item.key}
                    className="min-w-[148px] max-w-[148px] shrink-0 sm:min-w-[176px] sm:max-w-[176px] lg:min-w-[192px] lg:max-w-[192px]"
                  >
                    <MediaCard
                      item={item}
                      rank={variant === "top10" ? idx + 1 : undefined}
                      onQuickPreview={setPreviewItem}
                    />
                  </div>
                )
              )}
            </div>
          </div>

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 hidden w-12 bg-gradient-to-l from-[#09090B] to-transparent md:block"
          />
        </div>
      )}

      <QuickPreviewSheet
        item={previewItem}
        open={Boolean(previewItem)}
        onOpenChange={(open) => {
          if (!open) setPreviewItem(null);
        }}
      />
    </motion.section>
  );
}
