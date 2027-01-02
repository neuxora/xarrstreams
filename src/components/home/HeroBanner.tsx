import * as React from "react";
import Link from "@/components/ui/link";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react";
import { MagneticButton } from "@/components/ui/magnetic-button";
import { Bookmark, Check, Clapperboard, Info, Play } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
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

const HERO_SIZE = "h-svh min-h-[620px]";

/** Thumbnail cukup memakai ukuran kecil dari gambar TMDB yang sama. */
function thumbUrl(item: MediaItem): string | null {
  const url = item.backdropUrl || item.posterUrl;
  return url ? url.replace(/\/t\/p\/(w1280|w780|original)\//, "/t/p/w300/") : null;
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
  // Gambar baru tumbuh dari thumbnail-nya, menutupi gambar sebelumnya.
  const [growth, setGrowth] = React.useState<{
    previous: MediaItem;
    from: string;
  } | null>(null);
  const thumbRefs = React.useRef<(HTMLButtonElement | null)[]>([]);
  const [isPaused, setIsPaused] = React.useState(false);
  const [previewOpen, setPreviewOpen] = React.useState(false);
  const [trailerOpen, setTrailerOpen] = React.useState(false);
  const [inList, setInList] = React.useState(false);

  const activeItem = spotlights[activeIndex] || spotlights[0];
  const pauseRotation = isPaused || previewOpen || trailerOpen;

  const showSpotlight = (index: number) => {
    const hero = heroRef.current?.getBoundingClientRect();
    const thumb = thumbRefs.current[index]?.getBoundingClientRect();
    if (index === activeIndex || !spotlights[index]) return;
    if (hero && thumb) {
      const top = thumb.top - hero.top;
      const left = Math.max(0, thumb.left - hero.left);
      const right = Math.max(0, hero.right - thumb.right);
      const bottom = hero.bottom - thumb.bottom;
      setGrowth({
        previous: activeItem,
        from: `inset(${top}px ${right}px ${bottom}px ${left}px round 12px)`,
      });
    }
    setActiveIndex(index);
  };

  React.useEffect(() => {
    if (spotlights.length <= 1 || pauseRotation || prefersReduced) return;
    const timer = window.setTimeout(
      () => showSpotlight((activeIndex + 1) % spotlights.length),
      8000
    );
    return () => window.clearTimeout(timer);
  });

  React.useEffect(() => {
    if (!activeItem) return;
    const sync = () => setInList(isInMyList(activeItem.key));
    sync();
    window.addEventListener(STORAGE_SYNC_EVENT, sync);
    return () => window.removeEventListener(STORAGE_SYNC_EVENT, sync);
  }, [activeItem]);

  if (loading) {
    return (
      <section
        ref={heroRef}
        className={cn("relative w-full overflow-hidden bg-black", HERO_SIZE)}
      >
        <Skeleton className="h-full w-full rounded-none" />
      </section>
    );
  }

  if (error || !activeItem) {
    return (
      <section
        ref={heroRef}
        className="relative flex h-[54vh] min-h-[420px] items-end bg-[#121215] px-4 pb-12 sm:px-8"
      >
        <div className="mx-auto w-full max-w-7xl space-y-4">
          <h1 className="font-display text-3xl font-bold text-[#FAFAFA] sm:text-5xl">
            {t.home.fallbackHeroTitle}
          </h1>
          <p className="max-w-xl text-sm text-[#A1A1AA]">
            {t.home.fallbackHeroDesc}
          </p>
          <div className="flex gap-3">
            <Button asChild>
              <Link href="/anime">
                {t.home.exploreAnimeHub}
              </Link>
            </Button>
            <Button asChild variant="secondary">
              <Link href="/watch/movie/438631">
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

  const typeLabel =
    activeItem.mediaType === "movie"
      ? t.home.movieLabel
      : activeItem.mediaType === "tv"
        ? t.catalog.tvTab
        : "Anime";
  const meta = [
    [typeLabel, activeItem.year].filter(Boolean).join(" "),
    activeItem.rating > 0 ? `rating ${activeItem.rating}` : "",
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <section
      ref={heroRef}
      aria-label="Featured spotlight"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
      className={cn("relative w-full overflow-hidden bg-black", HERO_SIZE)}
    >
      <motion.div
        style={prefersReduced ? undefined : { y: parallaxY }}
        className="absolute inset-0 will-change-transform"
      >
        {growth && <HeroImage item={growth.previous} />}
        <div
          key={activeItem.key}
          className={cn("absolute inset-0", growth && "hero-grow")}
          style={
            growth
              ? ({ "--hero-from": growth.from } as React.CSSProperties)
              : undefined
          }
        >
          <HeroImage item={activeItem} priority />
        </div>
      </motion.div>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(#0009,#0003_14%,#0000_30%,#0003_48%,#000c_80%,#09090b)]"
      />

      <div className="relative z-10 flex h-full flex-col justify-end gap-6 px-4 pb-24 pt-24 sm:px-8 sm:pb-28 lg:flex-row lg:items-end lg:justify-between">
        <div
          key={activeItem.key}
          className={cn("max-w-xl space-y-4", growth && "rise-in")}
        >
          {activeItem.logoUrl ? (
            <>
              <img
                src={activeItem.logoUrl}
                alt=""
                className="h-auto max-h-28 w-auto max-w-[min(100%,400px)] object-contain object-left sm:max-h-36"
              />
              <h1 className="sr-only">{activeItem.title}</h1>
            </>
          ) : (
            <h1 className="font-display text-4xl font-bold leading-[1.05] tracking-tight text-white sm:text-6xl">
              {activeItem.title}
            </h1>
          )}

          <p className="line-clamp-2 max-w-lg text-sm leading-relaxed text-white/85 sm:text-base">
            {activeItem.overview || t.home.fallbackOverview}
          </p>

          <p className="text-sm text-white/75 tabular-nums">{meta}</p>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <MagneticButton>
              <Button asChild size="lg">
                <Link href={watchHref}>
                  <Play className="h-4 w-4 fill-current" strokeWidth={1.75} />
                  {t.home.play}
                </Link>
              </Button>
            </MagneticButton>

            <HeroIconButton
              label={inList ? "Remove from My List" : "Add to My List"}
              onClick={handleToggleMyList}
            >
              {inList ? (
                <Check className="h-4 w-4 text-[#10B981]" strokeWidth={2} />
              ) : (
                <Bookmark className="h-4 w-4" strokeWidth={1.75} />
              )}
            </HeroIconButton>
            <HeroIconButton
              label={t.home.trailer}
              onClick={() => setTrailerOpen(true)}
            >
              <Clapperboard className="h-4 w-4" strokeWidth={1.75} />
            </HeroIconButton>
            <HeroIconButton
              label={t.home.moreInfo}
              onClick={() => setPreviewOpen(true)}
            >
              <Info className="h-4 w-4" strokeWidth={1.75} />
            </HeroIconButton>
          </div>
        </div>

        {spotlights.length > 1 && (
          <div
            role="group"
            aria-label="Spotlight titles"
            className="no-scrollbar -mx-4 flex shrink-0 gap-2.5 overflow-x-auto px-4 py-1 sm:mx-0 sm:px-1"
          >
            {spotlights.map((item, idx) => {
              const selected = idx === activeIndex;
              const thumb = thumbUrl(item);
              return (
                <button
                  key={item.key}
                  ref={(el) => {
                    thumbRefs.current[idx] = el;
                  }}
                  type="button"
                  aria-pressed={selected}
                  aria-label={item.title}
                  onClick={() => showSpotlight(idx)}
                  className={cn(
                    "relative aspect-[16/10] w-[104px] shrink-0 cursor-pointer overflow-hidden rounded-xl bg-[#1E1E24] ring-2 transition-[translate,box-shadow,filter] duration-300 ease-(--ease-land) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F7F4EF] sm:w-[124px]",
                    selected
                      ? "ring-[#F7F4EF]"
                      : "brightness-60 ring-transparent hover:-translate-y-1 hover:brightness-100"
                  )}
                >
                  {thumb && (
                    <img
                      src={thumb}
                      alt=""
                      width={300}
                      height={169}
                      className="h-full w-full object-cover"
                    />
                  )}
                </button>
              );
            })}
          </div>
        )}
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

function HeroImage({
  item,
  priority = false,
}: {
  item: MediaItem;
  priority?: boolean;
}) {
  const src = item.backdropUrl || item.posterUrl;
  if (!src) return <div className="absolute inset-0 bg-[#121215]" />;
  return (
    <img
      src={src}
      alt=""
      width={1280}
      height={720}
      fetchPriority={priority ? "high" : undefined}
      decoding="async"
      className="absolute inset-0 h-full w-full object-cover object-[50%_20%]"
    />
  );
}

function HeroIconButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <Button
      type="button"
      size="icon"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="h-12 w-12 border border-white/20 bg-white/15 text-white shadow-none backdrop-blur-md hover:bg-white/25"
    >
      {children}
    </Button>
  );
}
