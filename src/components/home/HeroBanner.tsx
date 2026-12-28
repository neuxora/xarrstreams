"use client";

import * as React from "react";
import Link from "next/link";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react";
import { MagneticButton } from "@/components/ui/magnetic-button";
import { Bookmark, Check, Clapperboard, Info, Play, Star } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { getWatchHref } from "@/components/layout/CommandSearch";
import { useI18n } from "@/components/layout/LanguageProvider";
import { QuickPreviewSheet } from "@/components/media/QuickPreviewSheet";
import { TrailerModal } from "@/components/media/TrailerModal";
import {
  isInMyList,
  STORAGE_SYNC_EVENT,
  toggleMyListItem,
} from "@/lib/storage";
import { cn } from "@/lib/utils";
import type { MediaItem } from "@/types/media";

interface HeroBannerProps {
  items: MediaItem[];
  loading?: boolean;
  error?: boolean;
}

export function HeroBanner({
  items,
  loading = false,
  error = false,
}: HeroBannerProps) {
  const { t } = useI18n();
  const prefersReduced = useReducedMotion();
  const heroRef = React.useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const parallaxY = useTransform(scrollYProgress, [0, 1], ["0%", "14%"]);
  const spotlights = items.slice(0, 5);
  const [activeIndex, setActiveIndex] = React.useState(0);
  const [isPaused, setIsPaused] = React.useState(false);
  const [previewOpen, setPreviewOpen] = React.useState(false);
  const [trailerOpen, setTrailerOpen] = React.useState(false);
  const [inList, setInList] = React.useState(false);

  const activeItem = spotlights[activeIndex] || spotlights[0];
  const pauseRotation = isPaused || previewOpen || trailerOpen;

  React.useEffect(() => {
    if (spotlights.length <= 1 || pauseRotation) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % spotlights.length);
    }, 7000);
    return () => window.clearInterval(timer);
  }, [spotlights.length, pauseRotation]);

  React.useEffect(() => {
    if (!activeItem) return;
    const sync = () => setInList(isInMyList(activeItem.key));
    sync();
    window.addEventListener(STORAGE_SYNC_EVENT, sync);
    return () => window.removeEventListener(STORAGE_SYNC_EVENT, sync);
  }, [activeItem]);

  if (loading) {
    return (
      <section className="relative h-[68vh] min-h-[500px] max-h-[680px] w-full overflow-hidden bg-[#09090B]">
        <Skeleton className="h-full w-full rounded-none" />
      </section>
    );
  }

  if (error || !activeItem) {
    return (
      <section className="relative flex h-[54vh] min-h-[420px] items-end bg-[#121215] px-4 pb-12 sm:px-8">
        <div className="mx-auto w-full max-w-7xl space-y-4">
          <h1 className="font-display text-3xl font-bold text-[#FAFAFA] sm:text-5xl">
            {t.home.fallbackHeroTitle}
          </h1>
          <p className="max-w-xl text-sm text-[#A1A1AA]">
            {t.home.fallbackHeroDesc}
          </p>
          <div className="flex gap-3">
            <Button asChild>
              <Link href="/anime" prefetch={false}>
                {t.home.exploreAnimeHub}
              </Link>
            </Button>
            <Button asChild variant="secondary">
              <Link href="/watch/movie/438631" prefetch={false}>
                {t.home.watchFeatured}
              </Link>
            </Button>
          </div>
        </div>
      </section>
    );
  }

  const watchHref = getWatchHref(activeItem);

  const handleToggleMyList = () => {
    const res = toggleMyListItem({
      key: activeItem.key,
      id: activeItem.id,
      mediaType: activeItem.mediaType,
      title: activeItem.title,
      posterPath: activeItem.posterUrl,
      rating: activeItem.rating,
      year: activeItem.year,
      genres: activeItem.genres,
    });
    setInList(res.added);
    toast.success(
      res.added
        ? `Added "${activeItem.title}" to My List`
        : `Removed "${activeItem.title}" from My List`
    );
  };

  return (
    <section
      ref={heroRef}
      aria-label="Featured spotlight"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      className="relative h-[68vh] min-h-[500px] max-h-[680px] w-full overflow-hidden bg-[#09090B]"
    >
      <motion.div
        style={prefersReduced ? undefined : { y: parallaxY }}
        className="absolute inset-0 will-change-transform"
      >
        <AnimatePresence initial={false}>
          <motion.div
            key={activeItem.key}
            initial={{ opacity: 0, scale: 1.05 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{
              opacity: { duration: 0.8, ease: "easeOut" },
              scale: { duration: 7, ease: "linear" },
            }}
            className="absolute inset-0"
          >
            {activeItem.backdropUrl || activeItem.posterUrl ? (
              <img
                src={activeItem.backdropUrl || activeItem.posterUrl || ""}
                alt={activeItem.title}
                fetchPriority="high"
                decoding="async"
                className="h-full w-full object-cover object-center"
              />
            ) : (
              <div className="h-full w-full bg-[#121215]" />
            )}
          </motion.div>
        </AnimatePresence>
      </motion.div>

      {/* Dual scrim: bottom + left so title & overview remain high-contrast */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09090B] via-[#09090B]/55 to-black/30"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#09090B]/95 via-[#09090B]/50 to-transparent"
      />

      <div className="relative z-10 mx-auto flex h-full max-w-7xl flex-col justify-end px-4 pb-10 pt-20 sm:px-8 md:pb-12">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-2xl space-y-4">
            <div className="flex flex-wrap items-center gap-2.5 text-xs font-medium text-[#FAFAFA]/90 tabular-nums">
              <Badge variant="warm" className="uppercase">
                {activeItem.mediaType}
              </Badge>
              {activeItem.rating > 0 && (
                <span className="inline-flex items-center gap-1 text-[#FACC15]">
                  <Star className="h-3.5 w-3.5 fill-[#FACC15]" />
                  {activeItem.rating}
                </span>
              )}
              {activeItem.year && (
                <span className="text-[#A1A1AA]">{activeItem.year}</span>
              )}
              {activeItem.studio && (
                <span className="text-[#A1A1AA]">{activeItem.studio}</span>
              )}
              {activeItem.genres.slice(0, 2).map((genre) => (
                <span key={genre} className="text-[#A1A1AA]">
                  {genre}
                </span>
              ))}
            </div>

            {activeItem.logoUrl ? (
              <div className="max-w-sm">
                <img
                  src={activeItem.logoUrl}
                  alt={activeItem.title}
                  className="max-h-24 w-auto object-contain drop-shadow-2xl"
                />
                <h1 className="sr-only">{activeItem.title}</h1>
              </div>
            ) : (
              <h1 className="font-display text-3xl font-bold tracking-tight text-[#FAFAFA] sm:text-5xl">
                {activeItem.title}
              </h1>
            )}

            <p className="line-clamp-3 max-w-xl text-sm leading-relaxed text-[#FAFAFA]/80 sm:text-base">
              {activeItem.overview || t.home.fallbackOverview}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              {/* Selective single Magic UI BorderBeam accent on primary Hero CTA */}
              <MagneticButton>
                <div className="relative inline-flex rounded-xl p-[1px] overflow-hidden">
                  <span
                    aria-hidden="true"
                    className="border-beam-ring pointer-events-none absolute -inset-[120%] bg-[conic-gradient(from_0deg,transparent_0_280deg,#E11D48_320deg,#F7F4EF_360deg)] opacity-75"
                  />
                  <Button asChild size="lg" className="relative rounded-[11px]">
                    <Link href={watchHref} prefetch={false}>
                      <Play className="h-4 w-4 fill-current" strokeWidth={1.75} />
                      {t.home.play}
                    </Link>
                  </Button>
                </div>
              </MagneticButton>

              <Button
                type="button"
                variant="glass"
                size="lg"
                onClick={() => setTrailerOpen(true)}
              >
                <Clapperboard className="h-4 w-4" strokeWidth={1.75} />
                {t.home.trailer}
              </Button>

              <Button
                type="button"
                variant="glass"
                size="lg"
                onClick={() => setPreviewOpen(true)}
              >
                <Info className="h-4 w-4" strokeWidth={1.75} />
                {t.home.moreInfo}
              </Button>

              <Button
                type="button"
                variant="glass"
                size="icon"
                onClick={handleToggleMyList}
                aria-label={inList ? "Remove from My List" : "Add to My List"}
                className="h-12 w-12"
              >
                {inList ? (
                  <Check className="h-4 w-4 text-[#10B981]" strokeWidth={1.75} />
                ) : (
                  <Bookmark className="h-4 w-4" strokeWidth={1.75} />
                )}
              </Button>
            </div>
          </div>

          {/* Netflix-style minimal thin progress line indicators (no thumbnails) */}
          {spotlights.length > 1 && (
            <div
              role="tablist"
              aria-label="Spotlight slides"
              className="flex items-center gap-1.5 self-start md:self-end"
            >
              {spotlights.map((item, idx) => {
                const selected = idx === activeIndex;
                return (
                  <button
                    key={item.key}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    aria-label={`Spotlight ${item.title}`}
                    onClick={() => setActiveIndex(idx)}
                    className="group flex min-h-[44px] items-center px-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF] rounded-md"
                  >
                    <span
                      className={cn(
                        "relative block h-1 overflow-hidden rounded-full transition-all duration-300",
                        selected
                          ? "w-10 bg-white/25"
                          : "w-4 bg-white/25 group-hover:bg-white/50"
                      )}
                    >
                      {selected && (
                        <motion.span
                          key={`${activeItem.key}-${pauseRotation ? "paused" : "run"}`}
                          initial={{ width: pauseRotation ? "100%" : "0%" }}
                          animate={{ width: "100%" }}
                          transition={{
                            duration: pauseRotation ? 0 : 7,
                            ease: "linear",
                          }}
                          className="absolute inset-y-0 left-0 rounded-full bg-[#F7F4EF]"
                        />
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <QuickPreviewSheet
        item={activeItem}
        open={previewOpen}
        onOpenChange={setPreviewOpen}
      />

      <TrailerModal
        open={trailerOpen}
        onOpenChange={setTrailerOpen}
        mediaType={activeItem.mediaType}
        id={activeItem.id}
        title={activeItem.title}
      />
    </section>
  );
}
