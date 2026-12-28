"use client";

import * as React from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { Play, Star } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { getWatchHref } from "@/components/layout/CommandSearch";
import { useI18n } from "@/components/layout/LanguageProvider";
import { cn } from "@/lib/utils";
import type { MediaItem } from "@/types/media";

interface BentoSpotlightProps {
  items: MediaItem[];
}

export function BentoSpotlight({ items }: BentoSpotlightProps) {
  const { locale } = useI18n();
  const picks = items.slice(0, 5);
  if (picks.length < 3) return null;

  const heading = locale === "id" ? "Sorotan Pilihan" : "Curated Spotlight";
  const watchLabel = locale === "id" ? "Tonton" : "Watch";

  return (
    <motion.section
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.45, ease: "easeOut" }}
      aria-label={heading}
      className="mx-auto max-w-7xl space-y-4 px-4 sm:px-8"
    >
      <h2 className="font-display text-lg font-semibold tracking-tight text-[#FAFAFA] sm:text-xl">
        {heading}
      </h2>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:grid-rows-2">
        {picks.map((item, idx) => {
          const featured = idx === 0;
          const imgUrl = item.backdropUrl || item.posterUrl;
          const href = getWatchHref(item);

          return (
            <Link
              key={item.key}
              href={href}
              prefetch={false}
              onMouseMove={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                e.currentTarget.style.setProperty(
                  "--mx",
                  `${e.clientX - rect.left}px`
                );
                e.currentTarget.style.setProperty(
                  "--my",
                  `${e.clientY - rect.top}px`
                );
              }}
              className={cn(
                "card-spotlight group relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#121215] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF]",
                featured
                  ? "aspect-[16/10] sm:col-span-2 lg:aspect-auto lg:row-span-2 lg:min-h-[340px]"
                  : "aspect-[16/10] lg:min-h-[164px]"
              )}
            >
              {imgUrl && (
                <img
                  src={imgUrl}
                  alt={item.title}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              )}

              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/95 via-black/45 to-black/15"
              />

              <div className="absolute inset-x-0 bottom-0 flex flex-col justify-end gap-1.5 p-4">
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#E4E4E7] tabular-nums">
                  <Badge variant="default" className="uppercase text-[10px]">
                    {item.mediaType}
                  </Badge>
                  {item.year && <span>{item.year}</span>}
                  {item.rating > 0 && (
                    <span className="inline-flex items-center gap-0.5 text-[#FACC15]">
                      <Star className="h-3 w-3 fill-[#FACC15]" />
                      {item.rating}
                    </span>
                  )}
                </div>

                <h3
                  className={cn(
                    "font-display font-bold leading-snug text-[#FAFAFA]",
                    featured ? "text-xl sm:text-2xl line-clamp-2" : "text-sm line-clamp-1"
                  )}
                >
                  {item.title}
                </h3>

                {featured && item.overview && (
                  <p className="hidden max-w-md text-xs leading-relaxed text-[#D4D4D8] sm:line-clamp-2">
                    {item.overview}
                  </p>
                )}

                {featured && (
                  <span className="mt-1 inline-flex w-fit items-center gap-1.5 rounded-full bg-[#F7F4EF] px-3 py-1 text-xs font-semibold text-[#09090B]">
                    <Play className="h-3 w-3 fill-current" />
                    {watchLabel}
                  </span>
                )}
              </div>
            </Link>
          );
        })}
      </div>
    </motion.section>
  );
}
