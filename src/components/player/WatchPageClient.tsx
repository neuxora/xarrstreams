"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  Download,
  Layers,
  ListPlus,
  Maximize2,
  Minimize2,
  Play,
  Plus,
  Server,
  Share2,
  ShieldCheck,
  ShieldOff,
  Star,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { VidRiftPlayer } from "@/components/player/VidRiftPlayer";
import { DownloadModal } from "@/components/player/DownloadModal";
import { EpisodeSelector } from "@/components/player/EpisodeSelector";
import { CastCarousel } from "@/components/player/CastCarousel";
import { ReviewsSection } from "@/components/player/ReviewsSection";
import { TrailerModal } from "@/components/media/TrailerModal";
import { MediaCarousel } from "@/components/home/MediaCarousel";
import { getAvailableServers, type PlayerServerId } from "@/lib/servers";
import {
  createPlaylist,
  getPlaylists,
  isInMyList,
  STORAGE_SYNC_EVENT,
  toggleItemInPlaylist,
  toggleMyListItem,
} from "@/lib/storage";
import { cn } from "@/lib/utils";
import type {
  AnimeRelation,
  CastMember,
  CollectionSummary,
  CustomPlaylist,
  MediaItem,
  MediaReview,
  MediaType,
  TvEpisode,
  TvSeasonSummary,
} from "@/types/media";

interface WatchPageClientProps {
  mediaType: MediaType;
  id: number;
  malId?: number | null;
  title: string;
  subtitle?: string;
  overview: string;
  posterUrl: string | null;
  backdropUrl: string | null;
  rating: number;
  year: string;
  genres: string[];
  season?: number;
  episode?: number;
  isAnimeMovie?: boolean;
  totalAnimeEpisodes?: number;
  tvSeasons?: TvSeasonSummary[];
  tvEpisodes?: TvEpisode[];
  cast?: CastMember[];
  relations?: AnimeRelation[];
  recommendations: MediaItem[];
  collection?: CollectionSummary | null;
  collectionParts?: MediaItem[];
  reviews?: MediaReview[];
  studio?: string | null;
  initialDownloadOpen?: boolean;
}

export function WatchPageClient({
  mediaType,
  id,
  malId,
  title,
  subtitle,
  overview,
  posterUrl,
  backdropUrl,
  rating,
  year,
  genres,
  season = 1,
  episode = 1,
  isAnimeMovie = false,
  totalAnimeEpisodes = 12,
  tvSeasons = [],
  tvEpisodes = [],
  cast = [],
  relations = [],
  recommendations,
  collection = null,
  collectionParts = [],
  reviews = [],
  studio,
  initialDownloadOpen = false,
}: WatchPageClientProps) {
  const router = useRouter();
  const [downloadOpen, setDownloadOpen] = React.useState(initialDownloadOpen);
  const [trailerOpen, setTrailerOpen] = React.useState(false);
  const [playlistOpen, setPlaylistOpen] = React.useState(false);
  const [playlists, setPlaylists] = React.useState<CustomPlaylist[]>([]);
  const [newPlaylistName, setNewPlaylistName] = React.useState("");
  const [autoNextSec, setAutoNextSec] = React.useState<number | null>(null);
  const [theaterMode, setTheaterMode] = React.useState(false);
  const [dub, setDub] = React.useState(false);
  const [downloadInPlayer, setDownloadInPlayer] = React.useState(false);
  const [inList, setInList] = React.useState(false);
  const [activeSeason, setActiveSeason] = React.useState(season);
  const [activeEpisode, setActiveEpisode] = React.useState(episode);
  const [activeServer, setActiveServer] =
    React.useState<PlayerServerId>("vidrift");
  const [popupShield, setPopupShield] = React.useState(true);

  const availableServers = React.useMemo(
    () => getAvailableServers(mediaType),
    [mediaType]
  );
  const currentServerConfig =
    availableServers.find((s) => s.id === activeServer) || availableServers[0];

  const mediaKey = `${mediaType}:${id}`;

  React.useEffect(() => {
    setActiveSeason(season);
    setActiveEpisode(episode);
  }, [season, episode]);

  React.useEffect(() => {
    const sync = () => {
      setInList(isInMyList(mediaKey));
      setPlaylists(getPlaylists());
    };
    sync();
    window.addEventListener(STORAGE_SYNC_EVENT, sync);
    return () => window.removeEventListener(STORAGE_SYNC_EVENT, sync);
  }, [mediaKey]);

  React.useEffect(() => {
    setAutoNextSec(null);
  }, [mediaKey, activeSeason, activeEpisode]);

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select") return;
      if (e.key === "Escape" && theaterMode) {
        setTheaterMode(false);
      } else if (e.key.toLowerCase() === "t" && !e.metaKey && !e.ctrlKey && !e.altKey) {
        setTheaterMode((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [theaterMode]);

  const prevEpHref =
    mediaType === "tv" && activeEpisode > 1
      ? `/watch/tv/${id}/${activeSeason}/${activeEpisode - 1}`
      : mediaType === "anime" && !isAnimeMovie && activeEpisode > 1
      ? `/watch/anime/${id}/${activeEpisode - 1}`
      : null;

  const hasNextEp =
    mediaType === "tv"
      ? tvEpisodes.length === 0 || activeEpisode < tvEpisodes.length
      : mediaType === "anime" && !isAnimeMovie
      ? activeEpisode < totalAnimeEpisodes
      : false;

  const nextEpHref = hasNextEp
    ? mediaType === "tv"
      ? `/watch/tv/${id}/${activeSeason}/${activeEpisode + 1}`
      : `/watch/anime/${id}/${activeEpisode + 1}`
    : null;

  React.useEffect(() => {
    if (autoNextSec === null || !nextEpHref) return;
    if (autoNextSec <= 0) {
      setAutoNextSec(null);
      router.push(nextEpHref);
      return;
    }
    const timer = window.setTimeout(() => {
      setAutoNextSec((prev) => (prev !== null ? prev - 1 : null));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [autoNextSec, nextEpHref, router]);

  const handleTogglePlaylistItem = (playlistId: string, playlistName: string) => {
    const res = toggleItemInPlaylist(playlistId, {
      key: mediaKey,
      id,
      mediaType,
      title,
      posterPath: posterUrl,
      rating,
      year,
      genres,
    });
    setPlaylists(res.playlists);
    toast.success(
      res.added
        ? `Added "${title}" to "${playlistName}"`
        : `Removed "${title}" from "${playlistName}"`
    );
  };

  const handleCreatePlaylistAndAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const created = createPlaylist(newPlaylistName);
    if (!created) return;
    const res = toggleItemInPlaylist(created.id, {
      key: mediaKey,
      id,
      mediaType,
      title,
      posterPath: posterUrl,
      rating,
      year,
      genres,
    });
    setPlaylists(res.playlists);
    setNewPlaylistName("");
    toast.success(`Created "${created.name}" and added "${title}"`);
  };

  const handleToggleMyList = () => {
    const res = toggleMyListItem({
      key: mediaKey,
      id,
      mediaType,
      title,
      posterPath: posterUrl,
      rating,
      year,
      genres,
    });
    setInList(res.added);
    toast.success(
      res.added ? `Added "${title}" to My List` : `Removed "${title}" from My List`
    );
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success("Watch link copied to clipboard");
    } catch {
      toast.error("Unable to copy link");
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-10 px-4 pb-24 pt-20 sm:px-8">
      {theaterMode && (
        <div
          aria-hidden="true"
          onClick={() => setTheaterMode(false)}
          className="fixed inset-0 z-30 bg-black/92 backdrop-blur-sm transition-opacity"
        />
      )}

      <div className={cn("space-y-4", theaterMode && "relative z-40")}>
        <div className="relative">
          <VidRiftPlayer
            mediaType={mediaType}
            id={id}
            malId={malId}
            title={title}
            backdropUrl={backdropUrl}
            season={activeSeason}
            episode={activeEpisode}
            isAnimeMovie={isAnimeMovie}
            dub={dub}
            downloadInPlayer={downloadInPlayer}
            serverId={activeServer}
            popupShield={popupShield}
            theaterMode={theaterMode}
            onEpisodeChange={(sn, ep) => {
              if (sn) setActiveSeason(sn);
              setActiveEpisode(ep);
            }}
            onEnded={() => {
              if (nextEpHref) {
                setAutoNextSec(10);
              }
            }}
          />

          {autoNextSec !== null && nextEpHref && (
            <div
              role="dialog"
              aria-label="Up next episode countdown"
              className="mx-auto mt-3 flex max-w-6xl flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E11D48]/35 bg-[#121215]/95 px-4 py-3 shadow-2xl"
            >
              <div className="space-y-0.5">
                <p className="text-xs font-medium text-[#FDA4AF] tabular-nums">
                  Up Next in {autoNextSec}s
                </p>
                <p className="text-sm font-semibold text-[#FAFAFA]">
                  {title} · Episode {activeEpisode + 1}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    setAutoNextSec(null);
                    router.push(nextEpHref);
                  }}
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  Play Next Now
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => setAutoNextSec(null)}
                >
                  <X className="h-3.5 w-3.5" />
                  Cancel
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* Server Switcher, Popup Shield, Theater & Quick Episode Bar */}
        <section
          aria-label="Player server and popup shield controls"
          className={cn(
            "mx-auto space-y-2.5 rounded-2xl border border-white/[0.08] bg-[#121215] px-4 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] transition-all duration-300",
            theaterMode ? "max-w-7xl" : "max-w-6xl"
          )}
        >
          <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 pr-1 text-xs font-medium text-[#A1A1AA]">
                <Server className="h-3.5 w-3.5" strokeWidth={1.75} />
                Server:
              </span>
              {availableServers.map((server) => {
                const active = server.id === activeServer;
                return (
                  <button
                    key={server.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setActiveServer(server.id);
                      toast.success(`Switched player to ${server.label}`);
                    }}
                    className={cn(
                      "min-h-[40px] rounded-xl px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF]",
                      active
                        ? "bg-[#F7F4EF] text-[#09090B]"
                        : "border border-white/[0.08] bg-[#1E1E24] text-[#A1A1AA] hover:text-[#FAFAFA]"
                    )}
                  >
                    {server.label}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {prevEpHref && (
                <Button asChild size="sm" variant="secondary" className="h-10">
                  <Link href={prevEpHref}>
                    <ChevronLeft className="h-4 w-4" strokeWidth={1.75} />
                    Prev Ep
                  </Link>
                </Button>
              )}

              {nextEpHref && (
                <Button asChild size="sm" variant="secondary" className="h-10">
                  <Link href={nextEpHref}>
                    Next Ep
                    <ChevronRight className="h-4 w-4" strokeWidth={1.75} />
                  </Link>
                </Button>
              )}

              <button
                type="button"
                aria-pressed={theaterMode}
                onClick={() => setTheaterMode((prev) => !prev)}
                className={cn(
                  "inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF]",
                  theaterMode
                    ? "border-[#F7F4EF] bg-[#F7F4EF] text-[#09090B]"
                    : "border-white/[0.08] bg-[#1E1E24] text-[#A1A1AA] hover:text-[#FAFAFA]"
                )}
              >
                {theaterMode ? (
                  <Minimize2 className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                ) : (
                  <Maximize2 className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                )}
                <span>Theater</span>
              </button>

              {currentServerConfig.supportsSandbox ? (
                <button
                  type="button"
                  aria-pressed={popupShield}
                  onClick={() => {
                    const next = !popupShield;
                    setPopupShield(next);
                    toast.success(
                      next
                        ? "Popup Shield enabled — blocking popup tabs & redirects"
                        : "Popup Shield disabled for compatibility"
                    );
                  }}
                  className={cn(
                    "inline-flex min-h-[40px] items-center gap-2 rounded-xl border px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF]",
                    popupShield
                      ? "border-[#10B981]/35 bg-[#10B981]/15 text-[#34D399]"
                      : "border-white/[0.08] bg-[#1E1E24] text-[#A1A1AA] hover:text-[#FAFAFA]"
                  )}
                >
                  {popupShield ? (
                    <ShieldCheck className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                  ) : (
                    <ShieldOff className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                  )}
                  <span>Popup Shield: {popupShield ? "ON" : "OFF"}</span>
                </button>
              ) : (
                <div className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-white/[0.06] bg-[#09090B]/60 px-3.5 py-1.5 text-xs text-[#A1A1AA]">
                  <ShieldOff className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                  <span>Popup Shield: pilih server alternatif</span>
                </div>
              )}
            </div>
          </div>

          {currentServerConfig.supportsSandbox && popupShield && (
            <p className="text-xs text-[#A1A1AA]">
              Jika video tidak muncul atau menolak diputar, coba matikan Popup Shield atau pindah server.
            </p>
          )}
        </section>
      </div>

      {/* Action Bar */}
      <section className="mx-auto flex max-w-6xl flex-col justify-between gap-5 rounded-2xl border border-white/[0.08] bg-[#121215] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] md:flex-row md:items-center">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#A1A1AA] tabular-nums">
            <Badge variant="warm" className="uppercase">
              {mediaType}
            </Badge>
            {mediaType === "tv" && (
              <span className="font-medium text-[#FAFAFA]">
                Season {activeSeason} · Episode {activeEpisode}
              </span>
            )}
            {mediaType === "anime" && !isAnimeMovie && (
              <span className="font-medium text-[#FAFAFA]">
                Episode {activeEpisode}
              </span>
            )}
            {year && <span>{year}</span>}
            {rating > 0 && (
              <span className="inline-flex items-center gap-1 text-[#FACC15]">
                <Star className="h-3.5 w-3.5 fill-[#FACC15]" />
                {rating}
              </span>
            )}
            {studio && <span>· {studio}</span>}
          </div>

          <h1 className="font-display text-2xl font-bold tracking-tight text-[#FAFAFA] sm:text-3xl">
            {title}
          </h1>
          {subtitle && <p className="text-xs text-[#A1A1AA]">{subtitle}</p>}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {mediaType === "anime" && (
            <div
              role="group"
              aria-label="Audio language"
              className="inline-flex items-center rounded-xl border border-white/[0.08] bg-[#09090B] p-1"
            >
              <button
                type="button"
                onClick={() => setDub(false)}
                aria-pressed={!dub}
                className={cn(
                  "min-h-[38px] rounded-lg px-3 text-xs font-semibold transition-colors cursor-pointer",
                  !dub
                    ? "bg-[#F7F4EF] text-[#09090B]"
                    : "text-[#A1A1AA] hover:text-[#FAFAFA]"
                )}
              >
                SUB
              </button>
              <button
                type="button"
                onClick={() => setDub(true)}
                aria-pressed={dub}
                className={cn(
                  "min-h-[38px] rounded-lg px-3 text-xs font-semibold transition-colors cursor-pointer",
                  dub
                    ? "bg-[#F7F4EF] text-[#09090B]"
                    : "text-[#A1A1AA] hover:text-[#FAFAFA]"
                )}
              >
                DUB
              </button>
            </div>
          )}

          <Button
            type="button"
            variant="default"
            onClick={() => setDownloadOpen(true)}
          >
            <Download className="h-4 w-4" strokeWidth={1.75} />
            Download
          </Button>

          <Button
            type="button"
            variant="secondary"
            onClick={() => setTrailerOpen(true)}
          >
            <Clapperboard className="h-4 w-4" strokeWidth={1.75} />
            Trailer
          </Button>

          <Button
            type="button"
            variant="secondary"
            onClick={handleToggleMyList}
          >
            {inList ? (
              <Check className="h-4 w-4 text-[#10B981]" strokeWidth={1.75} />
            ) : (
              <Bookmark className="h-4 w-4" strokeWidth={1.75} />
            )}
            {inList ? "In My List" : "+ My List"}
          </Button>

          <Button
            type="button"
            variant="secondary"
            onClick={() => setPlaylistOpen(true)}
          >
            <ListPlus className="h-4 w-4" strokeWidth={1.75} />
            Playlist
          </Button>

          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={handleShare}
            aria-label="Share watch link"
          >
            <Share2 className="h-4 w-4" strokeWidth={1.75} />
          </Button>
        </div>
      </section>

      {/* Synopsis + Genres */}
      <section className="mx-auto max-w-6xl space-y-3">
        <p className="max-w-4xl text-sm leading-relaxed text-[#A1A1AA] sm:text-base">
          {overview || "Stream in HD directly through the XarrStreams player."}
        </p>
        {genres.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {genres.map((g) => (
              <Badge key={g} variant="muted">
                {g}
              </Badge>
            ))}
          </div>
        )}
      </section>

      {/* Episode Selector */}
      {mediaType === "tv" && (
        <div className="mx-auto max-w-6xl">
          <EpisodeSelector
            mode="tv"
            tvId={id}
            seasons={tvSeasons}
            currentSeason={activeSeason}
            currentEpisode={activeEpisode}
            episodes={tvEpisodes}
          />
        </div>
      )}

      {mediaType === "anime" && !isAnimeMovie && (
        <div className="mx-auto max-w-6xl">
          <EpisodeSelector
            mode="anime"
            animeId={id}
            totalEpisodes={totalAnimeEpisodes}
            currentEpisode={activeEpisode}
          />
        </div>
      )}

      {/* Anime Watch Order / Relations */}
      {mediaType === "anime" && relations.length > 0 && (
        <section className="mx-auto max-w-6xl space-y-4">
          <h2 className="font-display text-lg font-semibold text-[#FAFAFA]">
            Season &amp; Urutan Nonton
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {relations.map((rel) => (
              <Link
                key={`${rel.relationType}-${rel.id}`}
                href={`/watch/anime/${rel.id}/1`}
                className="flex items-center gap-3 rounded-xl border border-white/[0.08] bg-[#121215] p-3 transition-colors hover:bg-[#1E1E24] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF]"
              >
                <div className="h-16 w-12 shrink-0 overflow-hidden rounded-lg bg-[#1E1E24]">
                  {rel.coverUrl && (
                    <img
                      src={rel.coverUrl}
                      alt={rel.title}
                      className="h-full w-full object-cover"
                    />
                  )}
                </div>
                <div className="min-w-0">
                  <Badge variant="muted" className="mb-1 text-[10px]">
                    {rel.relationType.replace("_", " ")}
                  </Badge>
                  <p className="truncate text-sm font-medium text-[#FAFAFA]">
                    {rel.title}
                  </p>
                  <p className="text-xs text-[#A1A1AA] tabular-nums">
                    {rel.format || "ANIME"}
                    {rel.episodes ? ` · ${rel.episodes} Ep` : ""}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Franchise Collection Banner & Saga Strip */}
      {mediaType === "movie" && collection && (
        <section className="mx-auto max-w-6xl space-y-4 rounded-2xl border border-white/[0.08] bg-[#121215] p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Layers className="h-4 w-4 text-[#E11D48]" aria-hidden="true" />
              <div>
                <p className="text-xs font-medium text-[#A1A1AA]">
                  Franchise Collection
                </p>
                <h2 className="font-display text-lg font-semibold text-[#FAFAFA]">
                  {collection.name}
                </h2>
              </div>
            </div>
            <Link
              href={`/collection/${collection.id}`}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-white/10 bg-[#1E1E24] px-3.5 text-xs font-medium text-[#FAFAFA] transition-colors hover:bg-white/10"
            >
              View full saga
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {collectionParts.length > 0 && (
            <div className="flex gap-3 overflow-x-auto pb-1">
              {collectionParts.map((part, idx) => {
                const isCurrent = part.id === id;
                return (
                  <Link
                    key={part.key}
                    href={`/watch/movie/${part.id}`}
                    className={cn(
                      "flex min-w-[200px] max-w-[200px] shrink-0 items-center gap-3 rounded-xl border p-2.5 transition-colors",
                      isCurrent
                        ? "border-[#F7F4EF] bg-[#1E1E24]"
                        : "border-white/[0.06] bg-[#09090B]/70 hover:bg-[#1E1E24]"
                    )}
                  >
                    <div className="h-14 w-10 shrink-0 overflow-hidden rounded-md bg-[#1E1E24]">
                      {part.posterUrl && (
                        <img
                          src={part.posterUrl}
                          alt={part.title}
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-[11px] text-[#A1A1AA] tabular-nums">
                        Part {idx + 1} · {part.year || "TBA"}
                      </p>
                      <p className="truncate text-xs font-semibold text-[#FAFAFA]">
                        {part.title}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Cast */}
      <CastCarousel cast={cast} />

      {/* Community Reviews */}
      <ReviewsSection reviews={reviews} />

      {/* Recommendations */}
      {recommendations.length > 0 && (
        <div className="-mx-4 sm:-mx-8">
          <MediaCarousel title="More Like This" items={recommendations} />
        </div>
      )}

      <DownloadModal
        open={downloadOpen}
        onOpenChange={setDownloadOpen}
        mediaType={mediaType}
        id={id}
        title={title}
        season={activeSeason}
        episode={activeEpisode}
        onEnablePlayerDownload={
          mediaType === "anime"
            ? () => {
                setActiveServer("vidrift");
                setDownloadInPlayer(true);
                toast.success("Switched to VidRift with player download enabled");
              }
            : undefined
        }
      />
      <TrailerModal
        open={trailerOpen}
        onOpenChange={setTrailerOpen}
        mediaType={mediaType}
        id={id}
        title={title}
      />

      <Dialog open={playlistOpen} onOpenChange={setPlaylistOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Save to Custom Playlist</DialogTitle>
            <DialogDescription>
              Organize &ldquo;{title}&rdquo; into your personal watch folders.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreatePlaylistAndAdd} className="flex gap-2">
            <input
              type="text"
              value={newPlaylistName}
              onChange={(e) => setNewPlaylistName(e.target.value)}
              placeholder="New playlist name..."
              aria-label="New playlist name"
              className="h-10 flex-1 rounded-lg border border-white/[0.1] bg-[#09090B] px-3 text-sm text-[#FAFAFA] placeholder:text-[#A1A1AA] focus:outline-none focus:ring-2 focus:ring-[#F7F4EF]"
            />
            <Button type="submit" size="sm">
              <Plus className="h-4 w-4" />
              Create
            </Button>
          </form>

          <div className="max-h-64 space-y-2 overflow-y-auto pt-1">
            {playlists.length === 0 ? (
              <p className="rounded-xl border border-white/[0.06] bg-[#09090B]/60 p-4 text-center text-xs text-[#A1A1AA]">
                No custom playlists yet. Create your first folder above.
              </p>
            ) : (
              playlists.map((pl) => {
                const checked = pl.items.some((i) => i.key === mediaKey);
                return (
                  <button
                    key={pl.id}
                    type="button"
                    onClick={() => handleTogglePlaylistItem(pl.id, pl.name)}
                    className={cn(
                      "flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-sm transition-colors cursor-pointer",
                      checked
                        ? "border-emerald-500/40 bg-emerald-500/15 text-[#FAFAFA]"
                        : "border-white/[0.08] bg-[#141418] text-[#D4D4D8] hover:bg-white/[0.08]"
                    )}
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium">{pl.name}</p>
                      <p className="text-xs text-[#A1A1AA] tabular-nums">
                        {pl.items.length}{" "}
                        {pl.items.length === 1 ? "title" : "titles"}
                      </p>
                    </div>
                    {checked && (
                      <Check className="h-4 w-4 shrink-0 text-emerald-400" />
                    )}
                  </button>
                );
              })
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
