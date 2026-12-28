"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import {
  ArrowDownUp,
  Check,
  CheckCircle2,
  Download,
  Film,
  LayoutGrid,
  List,
  Play,
  Search,
} from "lucide-react";
import { useI18n } from "@/components/layout/LanguageProvider";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import {
  getProgressForKey,
  getWatchedEpisodes,
  markEpisodesUpTo,
  STORAGE_SYNC_EVENT,
  toggleEpisodeWatched,
} from "@/lib/storage";
import { cn } from "@/lib/utils";
import type { TvEpisode, TvSeasonSummary } from "@/types/media";

interface TvEpisodeSelectorProps {
  mode: "tv";
  tvId: number;
  seasons: TvSeasonSummary[];
  currentSeason: number;
  currentEpisode: number;
  episodes: TvEpisode[];
  onDownloadEpisode?: (season: number, episode: number) => void;
  compact?: boolean;
}

interface AnimeEpisodeSelectorProps {
  mode: "anime";
  animeId: number;
  totalEpisodes: number;
  currentEpisode: number;
  compact?: boolean;
}

type EpisodeSelectorProps = TvEpisodeSelectorProps | AnimeEpisodeSelectorProps;

export function EpisodeSelector(props: EpisodeSelectorProps) {
  const router = useRouter();
  const { locale } = useI18n();
  const [watchedEps, setWatchedEps] = React.useState<number[]>([]);
  const [currentProgressPct, setCurrentProgressPct] = React.useState(0);
  const [jumpValue, setJumpValue] = React.useState("");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [reversed, setReversed] = React.useState(false);
  const [viewMode, setViewMode] = React.useState<"card" | "list">(
    props.compact ? "list" : "card"
  );
  const blockSize = 50;
  const [activeBlock, setActiveBlock] = React.useState(
    String(Math.floor((props.currentEpisode - 1) / blockSize))
  );

  const mediaKey =
    props.mode === "tv"
      ? `tv:${props.tvId}:s${props.currentSeason}`
      : `anime:${props.animeId}`;

  const progressLookupKey =
    props.mode === "tv" ? `tv:${props.tvId}` : `anime:${props.animeId}`;
  const currentSeasonNumber = props.mode === "tv" ? props.currentSeason : 0;

  React.useEffect(() => {
    const sync = () => {
      const map = getWatchedEpisodes();
      setWatchedEps(map[mediaKey] || []);
      const prog = getProgressForKey(progressLookupKey);
      if (
        prog &&
        prog.duration > 0 &&
        prog.episode === props.currentEpisode &&
        (props.mode !== "tv" || prog.season === currentSeasonNumber)
      ) {
        setCurrentProgressPct(
          Math.min(100, Math.max(0, Math.round((prog.currentTime / prog.duration) * 100)))
        );
      } else {
        setCurrentProgressPct(0);
      }
    };
    sync();
    window.addEventListener(STORAGE_SYNC_EVENT, sync);
    return () => window.removeEventListener(STORAGE_SYNC_EVENT, sync);
  }, [mediaKey, progressLookupKey, props.currentEpisode, props.mode, currentSeasonNumber]);

  const handleToggleWatched = (epNum: number) => {
    toggleEpisodeWatched(mediaKey, epNum);
  };

  const handleMarkUpToCurrent = () => {
    markEpisodesUpTo(mediaKey, props.currentEpisode);
  };

  React.useEffect(() => {
    setActiveBlock(String(Math.floor((props.currentEpisode - 1) / blockSize)));
  }, [props.currentEpisode]);

  if (props.mode === "tv") {
    const seasons =
      props.seasons.length > 0
        ? props.seasons
        : [
            {
              id: 1,
              name: `Season ${props.currentSeason}`,
              seasonNumber: props.currentSeason,
              episodeCount: Math.max(props.episodes.length, props.currentEpisode, 10),
              posterUrl: null,
              airDate: "",
            },
          ];

    const fallbackEpisodes: TvEpisode[] =
      props.episodes.length > 0
        ? props.episodes
        : Array.from({
            length:
              seasons.find((s) => s.seasonNumber === props.currentSeason)
                ?.episodeCount || 10,
          }).map((_, i) => ({
            id: i + 1,
            episodeNumber: i + 1,
            seasonNumber: props.currentSeason,
            name: `Episode ${i + 1}`,
            overview: "",
            stillUrl: null,
            runtime: null,
            airDate: "",
          }));

    const watchedInSeason = fallbackEpisodes.filter((ep) =>
      watchedEps.includes(ep.episodeNumber)
    ).length;
    const seasonPct =
      fallbackEpisodes.length > 0
        ? Math.round((watchedInSeason / fallbackEpisodes.length) * 100)
        : 0;

    const q = searchQuery.trim().toLowerCase();
    const visibleEpisodes = fallbackEpisodes
      .filter((ep) => {
        if (!q) return true;
        return (
          String(ep.episodeNumber).includes(q) ||
          ep.name.toLowerCase().includes(q)
        );
      })
      .sort((a, b) =>
        reversed
          ? b.episodeNumber - a.episodeNumber
          : a.episodeNumber - b.episodeNumber
      );

    return (
      <section
        className={cn(
          "liquid-glass-subtle min-w-0 max-w-full overflow-hidden rounded-2xl p-3.5 sm:p-5",
          props.compact ? "flex max-h-[560px] flex-col gap-3" : "space-y-4"
        )}
      >
        <div
          className={cn(
            "flex flex-col gap-2",
            !props.compact && "sm:flex-row sm:items-center sm:justify-between"
          )}
        >
          <h2 className="font-display text-lg font-semibold text-[#FAFAFA]">
            Episodes
          </h2>
          <div className="flex flex-wrap items-center gap-3 text-xs text-[#A1A1AA] tabular-nums">
            {props.currentEpisode > 1 && (
              <button
                type="button"
                onClick={handleMarkUpToCurrent}
                className="cursor-pointer rounded-lg border border-white/10 bg-[#09090B] px-2.5 py-1 text-[11px] font-medium text-[#D4D4D8] transition-colors hover:border-emerald-500/40 hover:text-emerald-300"
              >
                Mark Ep 1–{props.currentEpisode} Watched
              </button>
            )}
            <span>
              {watchedInSeason} / {fallbackEpisodes.length} watched ({seasonPct}%)
            </span>
            <div className="h-1.5 w-24 overflow-hidden rounded-full bg-white/[0.08]">
              <div
                className="h-full rounded-full bg-emerald-400 transition-all duration-300"
                style={{ width: `${seasonPct}%` }}
              />
            </div>
          </div>
        </div>

        <Tabs
          value={String(props.currentSeason)}
          onValueChange={(val) => {
            router.push(`/watch/tv/${props.tvId}/${val}/1`);
          }}
          className={cn(props.compact && "flex min-h-0 flex-1 flex-col")}
        >
          <div
            className={cn(
              "flex flex-col gap-2.5",
              !props.compact && "lg:flex-row lg:items-center lg:justify-between"
            )}
          >
            <TabsList
              className={cn(
                "no-scrollbar flex w-full max-w-full flex-nowrap justify-start overflow-x-auto pb-1",
                !props.compact && "sm:inline-flex sm:w-auto sm:flex-wrap sm:overflow-visible sm:pb-0"
              )}
            >
              {seasons.map((season) => {
                const active = season.seasonNumber === props.currentSeason;
                return (
                  <TabsTrigger
                    key={season.seasonNumber}
                    value={String(season.seasonNumber)}
                    className="relative"
                  >
                    {active && (
                      <motion.span
                        layoutId="season-tab-indicator"
                        transition={{ type: "spring", stiffness: 380, damping: 30 }}
                        className="absolute inset-0 -z-10 rounded-lg bg-[#F7F4EF]"
                      />
                    )}
                    {season.name}
                  </TabsTrigger>
                );
              })}
            </TabsList>

            <div className="flex items-center gap-2">
              <div
                className={cn(
                  "relative min-w-0 flex-1",
                  !props.compact && "sm:w-52 sm:flex-none"
                )}
              >
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#A1A1AA]"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={
                    locale === "id" ? "Cari episode..." : "Search episode..."
                  }
                  aria-label={
                    locale === "id" ? "Cari episode" : "Search episodes"
                  }
                  className="h-9 w-full rounded-xl border border-white/[0.08] bg-[#09090B] pl-8 pr-3 text-xs text-[#FAFAFA] placeholder:text-[#71717A] focus:outline-none focus:ring-2 focus:ring-[#F7F4EF]"
                />
              </div>

              <button
                type="button"
                aria-pressed={reversed}
                onClick={() => setReversed((prev) => !prev)}
                className={cn(
                  "inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF]",
                  reversed
                    ? "border-[#F7F4EF] bg-[#F7F4EF] text-[#09090B]"
                    : "border-white/[0.08] bg-[#09090B] text-[#A1A1AA] hover:text-[#FAFAFA]"
                )}
              >
                <ArrowDownUp className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {reversed
                    ? locale === "id"
                      ? "Terbaru"
                      : "Newest"
                    : locale === "id"
                      ? "Urut"
                      : "Oldest"}
                </span>
              </button>

              {!props.compact && (
              <div
                role="group"
                aria-label="Episode view mode"
                className="inline-flex rounded-xl border border-white/[0.08] bg-[#09090B] p-0.5"
              >
                <button
                  type="button"
                  aria-pressed={viewMode === "card"}
                  aria-label="Card view"
                  onClick={() => setViewMode("card")}
                  className={cn(
                    "inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg transition-colors",
                    viewMode === "card"
                      ? "bg-[#F7F4EF] text-[#09090B]"
                      : "text-[#A1A1AA] hover:text-[#FAFAFA]"
                  )}
                >
                  <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-pressed={viewMode === "list"}
                  aria-label="List view"
                  onClick={() => setViewMode("list")}
                  className={cn(
                    "inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg transition-colors",
                    viewMode === "list"
                      ? "bg-[#F7F4EF] text-[#09090B]"
                      : "text-[#A1A1AA] hover:text-[#FAFAFA]"
                  )}
                >
                  <List className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
              )}
            </div>
          </div>

          <TabsContent
            value={String(props.currentSeason)}
            className={cn(
              "min-w-0 max-w-full",
              props.compact && "mt-3 min-h-0 flex-1 overflow-y-auto pb-1"
            )}
          >
            {visibleEpisodes.length === 0 ? (
              <p className="rounded-xl border border-white/[0.06] bg-[#09090B]/60 p-6 text-center text-xs text-[#A1A1AA]">
                {locale === "id"
                  ? "Tidak ada episode yang cocok dengan pencarian."
                  : "No episodes match your search."}
              </p>
            ) : (
              <div
                className={cn(
                  "min-w-0 max-w-full",
                  viewMode === "card"
                    ? "grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
                    : "space-y-2.5"
                )}
              >
                {visibleEpisodes.map((ep) => {
                  const isCurrent = ep.episodeNumber === props.currentEpisode;
                  const isWatched = watchedEps.includes(ep.episodeNumber);
                  return (
                    <div
                      key={ep.episodeNumber}
                      className={cn(
                        "group flex min-w-0 max-w-full items-center gap-1.5 overflow-hidden rounded-xl border p-2 transition-colors sm:gap-2 sm:p-2.5",
                        isCurrent
                          ? "border-[#F7F4EF]/60 bg-[#1E1E24]"
                          : isWatched
                            ? "border-emerald-500/25 bg-[#111715]"
                            : "border-white/[0.06] bg-[#09090B]/60 hover:bg-[#1E1E24]/70"
                      )}
                    >
                      <Link
                        href={`/watch/tv/${props.tvId}/${props.currentSeason}/${ep.episodeNumber}`}
                        prefetch={false}
                        className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF] sm:gap-3"
                      >
                        <div
                          className={cn(
                            "relative shrink-0 overflow-hidden rounded-lg bg-[#1E1E24]",
                            props.compact
                              ? "h-12 w-20"
                              : viewMode === "list"
                                ? "h-16 w-24 sm:h-20 sm:w-36"
                                : "h-14 w-24 sm:h-16 sm:w-28"
                          )}
                        >
                          {ep.stillUrl ? (
                            <img
                              src={ep.stillUrl}
                              alt={ep.name}
                              loading="lazy"
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center">
                              <Film className="h-4 w-4 text-[#A1A1AA]" />
                            </div>
                          )}
                          {isCurrent && (
                            <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                              <Play className="h-4 w-4 fill-[#F7F4EF] text-[#F7F4EF]" />
                            </div>
                          )}
                          {isCurrent && currentProgressPct > 0 && (
                            <div className="absolute inset-x-0 bottom-0 h-1 bg-black/60">
                              <div
                                className="h-full bg-[#E11D48]"
                                style={{ width: `${currentProgressPct}%` }}
                              />
                            </div>
                          )}
                        </div>

                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#A1A1AA] tabular-nums">
                            <span className="shrink-0">Ep {ep.episodeNumber}</span>
                            {ep.runtime && (
                              <span className="shrink-0">· {ep.runtime}m</span>
                            )}
                            {!props.compact && viewMode === "list" && ep.airDate && (
                              <span className="truncate">· {ep.airDate}</span>
                            )}
                          </div>
                          <p
                            className={cn(
                              "truncate font-medium text-[#FAFAFA]",
                              props.compact ? "text-xs" : "text-sm"
                            )}
                          >
                            {ep.name}
                          </p>
                          {!props.compact && viewMode === "list" && ep.overview && (
                            <p className="line-clamp-2 text-xs leading-relaxed text-[#A1A1AA]">
                              {ep.overview}
                            </p>
                          )}
                        </div>
                      </Link>

                      {!props.compact && props.onDownloadEpisode && (
                        <button
                          type="button"
                          onClick={() =>
                            props.onDownloadEpisode?.(
                              props.currentSeason,
                              ep.episodeNumber
                            )
                          }
                          aria-label={`Download episode ${ep.episodeNumber}`}
                          title={
                            locale === "id"
                              ? `Unduh Episode ${ep.episodeNumber}`
                              : `Download Episode ${ep.episodeNumber}`
                          }
                          className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-white/[0.08] bg-[#141418] text-[#A1A1AA] transition-colors hover:border-white/20 hover:text-[#FAFAFA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF] sm:h-9 sm:w-9"
                        >
                          <Download className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => handleToggleWatched(ep.episodeNumber)}
                        aria-pressed={isWatched}
                        aria-label={
                          isWatched
                            ? `Mark episode ${ep.episodeNumber} unwatched`
                            : `Mark episode ${ep.episodeNumber} watched`
                        }
                        className={cn(
                          "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF] sm:h-9 sm:w-9",
                          isWatched
                            ? "border-emerald-500/40 bg-emerald-500/20 text-emerald-300"
                            : "border-white/[0.08] bg-[#141418] text-[#A1A1AA] hover:text-[#FAFAFA]"
                        )}
                      >
                        <Check className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </section>
    );
  }

  // Anime Episode Selector with 50-episode blocks + Jump to Ep
  const total = Math.max(1, props.totalEpisodes);
  const blockCount = Math.ceil(total / blockSize);
  const watchedAnimeCount = watchedEps.filter((n) => n >= 1 && n <= total).length;
  const animePct = Math.round((watchedAnimeCount / total) * 100);
  const isCurrentAnimeWatched = watchedEps.includes(props.currentEpisode);

  const handleJump = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(jumpValue);
    if (!Number.isFinite(num) || num < 1) return;
    const clamped = Math.min(total, Math.floor(num));
    router.push(`/watch/anime/${props.animeId}/${clamped}`);
    setJumpValue("");
  };

  return (
    <section
      className={cn(
        "liquid-glass-subtle min-w-0 max-w-full overflow-hidden rounded-2xl p-3.5 sm:p-5",
        props.compact ? "flex max-h-[560px] flex-col gap-3" : "space-y-4"
      )}
    >
      <div
        className={cn(
          "flex flex-col gap-3",
          !props.compact && "sm:flex-row sm:items-center sm:justify-between"
        )}
      >
        <div className="space-y-1">
          <h2 className="font-display text-lg font-semibold text-[#FAFAFA]">
            Episodes ({total})
          </h2>
          <div className="flex items-center gap-3 text-xs text-[#A1A1AA] tabular-nums">
            <span>
              {watchedAnimeCount} / {total} watched ({animePct}%)
            </span>
            <div className="h-1.5 w-24 overflow-hidden rounded-full bg-white/[0.08]">
              <div
                className="h-full rounded-full bg-emerald-400 transition-all duration-300"
                style={{ width: `${animePct}%` }}
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleToggleWatched(props.currentEpisode)}
            aria-pressed={isCurrentAnimeWatched}
            className={cn(
              "inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF]",
              isCurrentAnimeWatched
                ? "border-emerald-500/40 bg-emerald-500/20 text-emerald-300"
                : "border-white/[0.1] bg-[#09090B] text-[#FAFAFA] hover:bg-white/[0.08]"
            )}
          >
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
            {isCurrentAnimeWatched
              ? `Ep ${props.currentEpisode} Watched`
              : `Mark Ep ${props.currentEpisode} Watched`}
          </button>

          {props.currentEpisode > 1 && (
            <button
              type="button"
              onClick={handleMarkUpToCurrent}
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg border border-white/[0.1] bg-[#09090B] px-3 text-xs font-medium text-[#D4D4D8] transition-colors hover:border-emerald-500/40 hover:text-emerald-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF]"
            >
              Mark 1–{props.currentEpisode} Watched
            </button>
          )}

          <button
            type="button"
            aria-pressed={reversed}
            onClick={() => setReversed((prev) => !prev)}
            className={cn(
              "inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF]",
              reversed
                ? "border-[#F7F4EF] bg-[#F7F4EF] text-[#09090B]"
                : "border-white/[0.1] bg-[#09090B] text-[#A1A1AA] hover:text-[#FAFAFA]"
            )}
          >
            <ArrowDownUp className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {reversed
                ? locale === "id"
                  ? "Terbaru"
                  : "Newest"
                : locale === "id"
                  ? "Urut"
                  : "Oldest"}
            </span>
          </button>

          <form
            onSubmit={handleJump}
            className={cn(
              "flex items-center gap-2",
              props.compact && "w-full min-w-0"
            )}
          >
            <input
              type="number"
              min={1}
              max={total}
              value={jumpValue}
              onChange={(e) => setJumpValue(e.target.value)}
              placeholder="Jump to Ep..."
              aria-label="Jump to episode number"
              className={cn(
                "h-10 rounded-lg border border-white/[0.1] bg-[#09090B] px-3 text-xs text-[#FAFAFA] placeholder:text-[#A1A1AA] focus:outline-none focus:ring-2 focus:ring-[#F7F4EF]",
                props.compact ? "min-w-0 flex-1" : "w-36"
              )}
            />
            <Button type="submit" size="sm" variant="secondary" className="shrink-0">
              Go
            </Button>
          </form>
        </div>
      </div>

      <Tabs
        value={activeBlock}
        onValueChange={setActiveBlock}
        className={cn(props.compact && "flex min-h-0 flex-1 flex-col")}
      >
        {blockCount > 1 && (
          <TabsList
            className={cn(
              "no-scrollbar flex w-full max-w-full flex-nowrap justify-start overflow-x-auto pb-1",
              !props.compact && "sm:flex-wrap sm:overflow-visible sm:pb-0"
            )}
          >
            {Array.from({ length: blockCount }).map((_, idx) => {
              const start = idx * blockSize + 1;
              const end = Math.min(total, (idx + 1) * blockSize);
              const isSelected = String(idx) === activeBlock;
              return (
                <TabsTrigger
                  key={idx}
                  value={String(idx)}
                  className="relative tabular-nums"
                >
                  {isSelected && (
                    <motion.span
                      layoutId="anime-range-indicator"
                      transition={{ type: "spring", stiffness: 380, damping: 30 }}
                      className="absolute inset-0 -z-10 rounded-lg bg-[#F7F4EF]"
                    />
                  )}
                  {start}–{end}
                </TabsTrigger>
              );
            })}
          </TabsList>
        )}

        {Array.from({ length: blockCount }).map((_, idx) => {
          const start = idx * blockSize + 1;
          const end = Math.min(total, (idx + 1) * blockSize);
          const eps = Array.from(
            { length: end - start + 1 },
            (__, offset) => start + offset
          );
          if (reversed) eps.reverse();

          return (
            <TabsContent
              key={idx}
              value={String(idx)}
              className={cn(
                props.compact && "mt-3 min-h-0 flex-1 overflow-y-auto pb-1"
              )}
            >
              <div
                className={cn(
                  "grid grid-cols-5 gap-2",
                  !props.compact && "sm:grid-cols-8 md:grid-cols-10"
                )}
              >
                {eps.map((epNum) => {
                  const isCurrent = epNum === props.currentEpisode;
                  const isWatched = watchedEps.includes(epNum);
                  return (
                    <Link
                      key={epNum}
                      href={`/watch/anime/${props.animeId}/${epNum}`}
                      prefetch={false}
                      className={cn(
                        "relative flex min-h-[44px] items-center justify-center gap-1 rounded-lg border text-xs font-medium tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF]",
                        isCurrent
                          ? "border-[#F7F4EF] bg-[#F7F4EF] text-[#09090B]"
                          : isWatched
                          ? "border-white/[0.08] bg-[#1E1E24]/80 text-[#A1A1AA] hover:text-[#FAFAFA]"
                          : "border-white/[0.08] bg-[#09090B]/70 text-[#FAFAFA] hover:bg-[#1E1E24]"
                      )}
                    >
                      <span>{epNum}</span>
                      {isWatched && !isCurrent && (
                        <CheckCircle2
                          className="h-3 w-3 text-[#10B981]"
                          aria-label="Watched"
                        />
                      )}
                    </Link>
                  );
                })}
              </div>
            </TabsContent>
          );
        })}
      </Tabs>
    </section>
  );
}
