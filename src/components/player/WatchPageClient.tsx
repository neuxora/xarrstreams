import * as React from "react";
import Link from "@/components/ui/link";
import clientOnly from "@/lib/client-only";
import { useRouter } from "@/lib/navigation";
import {
  Bookmark,
  Captions,
  Check,
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  Clock,
  Download,
  Fullscreen,
  ImageDown,
  Keyboard,
  ListPlus,
  Maximize2,
  Minimize2,
  RefreshCw,
  Server,
  Share2,
  ShieldCheck,
  ShieldOff,
  Star,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { VidRiftPlayer, type PlayerSync } from "@/components/player/VidRiftPlayer";
import { EpisodeSelector } from "@/components/player/EpisodeSelector";
import { CastCarousel } from "@/components/player/CastCarousel";
import { CollectionSagaCard } from "@/components/player/CollectionSagaCard";
import { PersonalRatingCard } from "@/components/player/PersonalRatingCard";
import { ReviewsSection } from "@/components/player/ReviewsSection";
import { UpNextOverlay } from "@/components/player/UpNextOverlay";
import { MediaCarousel } from "@/components/home/MediaCarousel";
import { useI18n } from "@/components/layout/LanguageProvider";

const NobarPanel = clientOnly(
  () => import("@/components/player/NobarPanel").then((m) => m.NobarPanel),
  { ssr: false }
);
const DownloadModal = clientOnly(
  () => import("@/components/player/DownloadModal").then((m) => m.DownloadModal),
  { ssr: false }
);
const PlaylistPickerDialog = clientOnly(
  () =>
    import("@/components/player/PlaylistPickerDialog").then(
      (m) => m.PlaylistPickerDialog
    ),
  { ssr: false }
);
const ShareCardDialog = clientOnly(
  () =>
    import("@/components/player/ShareCardDialog").then((m) => m.ShareCardDialog),
  { ssr: false }
);
const TrailerModal = clientOnly(
  () => import("@/components/media/TrailerModal").then((m) => m.TrailerModal),
  { ssr: false }
);
const PlayerShortcutsDialog = clientOnly(
  () =>
    import("@/components/player/PlayerShortcutsDialog").then(
      (m) => m.PlayerShortcutsDialog
    ),
  { ssr: false }
);
import { getAnimeDetail } from "@/lib/anilist";
import { roomFromHash } from "@/lib/nobar";
import { getNobarSession } from "@/lib/nobar-session";
import {
  getAvailableServers,
  getDefaultServerId,
  type PlayerServerId,
} from "@/lib/servers";
import {
  createPlaylist,
  getPlaylists,
  getPreferredServer,
  getProgressForKey,
  isInMyList,
  savePreferredServer,
  STORAGE_SYNC_EVENT,
  toggleItemInPlaylist,
  toggleMyListItem,
} from "@/lib/storage";
import { cn } from "@/lib/utils";
import type {
  AnimeDetail,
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
  const { locale, t } = useI18n();
  const [downloadOpen, setDownloadOpen] = React.useState(initialDownloadOpen);
  const [downloadTarget, setDownloadTarget] = React.useState<{
    season: number;
    episode: number;
  } | null>(null);
  const [trailerOpen, setTrailerOpen] = React.useState(false);
  const [playlistOpen, setPlaylistOpen] = React.useState(false);
  const [shareCardOpen, setShareCardOpen] = React.useState(false);
  const [shortcutsOpen, setShortcutsOpen] = React.useState(false);
  const [subtitleSheetOpen, setSubtitleSheetOpen] = React.useState(false);
  const [subtitleStatus, setSubtitleStatus] = React.useState<{
    active: boolean;
    offsetSec: number;
  }>({ active: false, offsetSec: 0 });
  const toggleFullscreenRef = React.useRef<(() => void) | null>(null);
  const [playlists, setPlaylists] = React.useState<CustomPlaylist[]>([]);
  const [autoNextSec, setAutoNextSec] = React.useState<number | null>(null);
  const [theaterMode, setTheaterMode] = React.useState(false);
  const [dub, setDub] = React.useState(false);
  const [inList, setInList] = React.useState(false);
  const [activeSeason, setActiveSeason] = React.useState(season);
  const [activeEpisode, setActiveEpisode] = React.useState(episode);
  const [activeServer, setActiveServer] = React.useState<PlayerServerId>(() =>
    getDefaultServerId(mediaType)
  );
  const [nobarOpen, setNobarOpen] = React.useState(false);
  const [nobarInvite, setNobarInvite] = React.useState(0);
  const [nobarSync, setNobarSync] = React.useState<PlayerSync | undefined>();
  const [popupShield, setPopupShield] = React.useState(false);
  const [savedTimeSec, setSavedTimeSec] = React.useState(0);
  const [hydratedAnime, setHydratedAnime] = React.useState<AnimeDetail | null>(
    null
  );

  const availableServers = React.useMemo(
    () => getAvailableServers(mediaType),
    [mediaType]
  );
  // Nobar hanya bisa mengendalikan VidRift. Pilihan server pengguna tidak ikut berubah.
  const playerServer: PlayerServerId = nobarSync ? "vidrift" : activeServer;
  const currentServerConfig =
    availableServers.find((s) => s.id === playerServer) || availableServers[0];

  const mediaKey = `${mediaType}:${id}`;

  React.useEffect(() => {
    const openIfInvited = () => {
      if (roomFromHash(window.location.hash) || getNobarSession()?.mediaKey === mediaKey) {
        setNobarOpen(true);
      }
    };
    openIfInvited();
    // Link undangan lain yang dibuka di tab ini hanya mengganti hash, jadi panel dipasang ulang.
    const handleHashChange = () => {
      if (!roomFromHash(window.location.hash)) return;
      setNobarInvite((count) => count + 1);
      setNobarOpen(true);
    };
    window.addEventListener("hashchange", handleHashChange);
    return () => window.removeEventListener("hashchange", handleHashChange);
  }, [mediaKey]);

  const handleNobarNavigate = React.useCallback(
    (nextSeason: number, nextEpisode: number) => {
      if (mediaType === "tv") router.push(`/watch/tv/${id}/${nextSeason}/${nextEpisode}`);
      else if (mediaType === "anime") router.push(`/watch/anime/${id}/${nextEpisode}`);
    },
    [id, mediaType, router]
  );

  React.useEffect(() => {
    setHydratedAnime(null);
    if (mediaType !== "anime") return;
    if (overview || title !== `Anime #${id}`) return;

    let cancelled = false;
    getAnimeDetail(id)
      .then((detail) => {
        if (!cancelled && detail) {
          setHydratedAnime(detail);
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [id, mediaType, overview, title]);

  const resolvedTitle = hydratedAnime?.title || title;
  const resolvedSubtitle = hydratedAnime?.nativeTitle || subtitle;
  const resolvedOverview = hydratedAnime?.overview || overview;
  const resolvedPosterUrl = hydratedAnime?.posterUrl || posterUrl;
  const resolvedBackdropUrl = hydratedAnime?.backdropUrl || backdropUrl;
  const resolvedRating = hydratedAnime?.rating || rating;
  const resolvedYear = hydratedAnime?.seasonYear
    ? String(hydratedAnime.seasonYear)
    : year;
  const resolvedGenres =
    hydratedAnime && hydratedAnime.genres.length > 0
      ? hydratedAnime.genres
      : genres;
  const resolvedMalId = hydratedAnime?.idMal ?? malId;
  const resolvedIsAnimeMovie = hydratedAnime
    ? hydratedAnime.format === "MOVIE"
    : isAnimeMovie;
  const resolvedTotalAnimeEpisodes =
    hydratedAnime?.availableEpisodes || totalAnimeEpisodes;
  const resolvedRelations =
    hydratedAnime && hydratedAnime.relations.length > 0
      ? hydratedAnime.relations
      : relations;
  const resolvedRecommendations =
    hydratedAnime && hydratedAnime.recommendations.length > 0
      ? hydratedAnime.recommendations
      : recommendations;
  const resolvedStudio = hydratedAnime?.studio || studio;

  React.useEffect(() => {
    setActiveSeason(season);
    setActiveEpisode(episode);
  }, [season, episode]);

  React.useEffect(() => {
    if (
      typeof window !== "undefined" &&
      new URLSearchParams(window.location.search).get("download") === "1"
    ) {
      setDownloadOpen(true);
    }
  }, []);

  React.useEffect(() => {
    const preferred = getPreferredServer(mediaType);
    if (preferred && availableServers.some((s) => s.id === preferred)) {
      setActiveServer(preferred);
    }
  }, [mediaType, availableServers]);

  const handleSelectServer = React.useCallback(
    (nextServerId: PlayerServerId, label?: string) => {
      if (nobarSync) {
        toast.info(t.nobar.serverLocked);
        return;
      }
      setActiveServer(nextServerId);
      savePreferredServer(mediaType, nextServerId);
      const resolvedLabel =
        label ||
        availableServers.find((s) => s.id === nextServerId)?.label ||
        nextServerId;
      toast.success(`Switched player to ${resolvedLabel}`);
    },
    [availableServers, mediaType, nobarSync, t]
  );

  const handleCycleServer = React.useCallback(() => {
    if (availableServers.length <= 1) return;
    const currentIdx = availableServers.findIndex((s) => s.id === activeServer);
    const next = availableServers[(currentIdx + 1) % availableServers.length];
    if (next) {
      handleSelectServer(next.id, next.label);
    }
  }, [activeServer, availableServers, handleSelectServer]);

  React.useEffect(() => {
    const sync = () => {
      setInList(isInMyList(mediaKey));
      setPlaylists(getPlaylists());
      const prog = getProgressForKey(mediaKey);
      if (
        prog &&
        prog.currentTime > 5 &&
        (mediaType === "movie" ||
          (prog.episode === activeEpisode &&
            (mediaType !== "tv" || prog.season === activeSeason)))
      ) {
        setSavedTimeSec(Math.floor(prog.currentTime));
      } else {
        setSavedTimeSec(0);
      }
    };
    sync();
    window.addEventListener(STORAGE_SYNC_EVENT, sync);
    return () => window.removeEventListener(STORAGE_SYNC_EVENT, sync);
  }, [mediaKey, mediaType, activeSeason, activeEpisode]);

  React.useEffect(() => {
    setAutoNextSec(null);
  }, [mediaKey, activeSeason, activeEpisode]);

  const prevEpHref =
    mediaType === "tv" && activeEpisode > 1
      ? `/watch/tv/${id}/${activeSeason}/${activeEpisode - 1}`
      : mediaType === "anime" && !resolvedIsAnimeMovie && activeEpisode > 1
      ? `/watch/anime/${id}/${activeEpisode - 1}`
      : null;

  const hasNextEp =
    mediaType === "tv"
      ? tvEpisodes.length === 0 || activeEpisode < tvEpisodes.length
      : mediaType === "anime" && !resolvedIsAnimeMovie
      ? activeEpisode < resolvedTotalAnimeEpisodes
      : false;

  const nextEpHref = hasNextEp
    ? mediaType === "tv"
      ? `/watch/tv/${id}/${activeSeason}/${activeEpisode + 1}`
      : `/watch/anime/${id}/${activeEpisode + 1}`
    : null;

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (
        tag === "input" ||
        tag === "textarea" ||
        tag === "select" ||
        target?.isContentEditable
      ) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const lower = e.key.toLowerCase();
      if (e.key === "Escape" && theaterMode) {
        setTheaterMode(false);
      } else if (lower === "t") {
        setTheaterMode((prev) => !prev);
      } else if (lower === "s" && currentServerConfig.supportsSandbox) {
        setPopupShield((prev) => {
          const next = !prev;
          toast.success(
            next
              ? "Popup Shield enabled — blocking popup tabs & redirects"
              : "Popup Shield disabled for compatibility"
          );
          return next;
        });
      } else if (lower === "n" && nextEpHref) {
        router.push(nextEpHref);
      } else if (lower === "p" && prevEpHref) {
        router.push(prevEpHref);
      } else if (lower === "d") {
        setDownloadOpen(true);
      } else if (lower === "c") {
        setShareCardOpen(true);
      } else if (e.key === "?") {
        setShortcutsOpen((prev) => !prev);
      } else if (
        e.key === "1" ||
        e.key === "2" ||
        e.key === "3" ||
        e.key === "4"
      ) {
        const idx = Number(e.key) - 1;
        const candidate = availableServers[idx];
        if (candidate) {
          handleSelectServer(candidate.id, candidate.label);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    availableServers,
    currentServerConfig.supportsSandbox,
    handleSelectServer,
    nextEpHref,
    prevEpHref,
    router,
    theaterMode,
  ]);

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
      title: resolvedTitle,
      posterPath: resolvedPosterUrl,
      rating: resolvedRating,
      year: resolvedYear,
      genres: resolvedGenres,
    });
    setPlaylists(res.playlists);
    toast.success(
      res.added
        ? `Added "${resolvedTitle}" to "${playlistName}"`
        : `Removed "${resolvedTitle}" from "${playlistName}"`
    );
  };

  const handleCreatePlaylistAndAdd = (name: string) => {
    const created = createPlaylist(name);
    if (!created) return;
    const res = toggleItemInPlaylist(created.id, {
      key: mediaKey,
      id,
      mediaType,
      title: resolvedTitle,
      posterPath: resolvedPosterUrl,
      rating: resolvedRating,
      year: resolvedYear,
      genres: resolvedGenres,
    });
    setPlaylists(res.playlists);
    toast.success(`Created "${created.name}" and added "${resolvedTitle}"`);
  };

  const handleToggleMyList = () => {
    const res = toggleMyListItem({
      key: mediaKey,
      id,
      mediaType,
      title: resolvedTitle,
      posterPath: resolvedPosterUrl,
      rating: resolvedRating,
      year: resolvedYear,
      genres: resolvedGenres,
    });
    setInList(res.added);
    toast.success(
      res.added
        ? `Added "${resolvedTitle}" to My List`
        : `Removed "${resolvedTitle}" from My List`
    );
  };

  const formatTimestamp = (sec: number) => {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    const pad = (n: number) => String(n).padStart(2, "0");
    return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success(t.watch.linkCopied);
    } catch {
      toast.error(t.watch.linkCopyFailed);
    }
  };

  const handleShareAtTimestamp = async () => {
    if (savedTimeSec <= 5) return;
    try {
      const shareUrl = `${window.location.origin}${window.location.pathname}?t=${savedTimeSec}`;
      await navigator.clipboard.writeText(shareUrl);
      toast.success(
        `${t.watch.timestampCopied} (${formatTimestamp(savedTimeSec)})`
      );
    } catch {
      toast.error(t.watch.linkCopyFailed);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-8 overflow-x-clip px-3 pb-36 pt-16 sm:px-8 sm:pt-20">
      {theaterMode && (
        <div
          aria-hidden="true"
          onClick={() => setTheaterMode(false)}
          className="fixed inset-0 z-30 bg-black/92 backdrop-blur-sm transition-opacity"
        />
      )}

      <div
        className={cn(
          "mx-auto space-y-4",
          theaterMode
            ? "relative z-40 max-w-7xl"
            : (nobarOpen ||
                mediaType === "tv" ||
                (mediaType === "anime" && !resolvedIsAnimeMovie))
              ? "max-w-7xl lg:grid lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start lg:gap-5 lg:space-y-0"
              : "max-w-6xl"
        )}
      >
        <div className="min-w-0 space-y-4">
        <div className="relative">
          <VidRiftPlayer
            mediaType={mediaType}
            id={id}
            malId={resolvedMalId}
            title={resolvedTitle}
            year={resolvedYear}
            backdropUrl={resolvedBackdropUrl}
            season={activeSeason}
            episode={activeEpisode}
            isAnimeMovie={resolvedIsAnimeMovie}
            dub={dub}
            serverId={playerServer}
            sync={nobarSync}
            popupShield={popupShield}
            theaterMode={theaterMode}
            onFallbackToDefaultServer={() =>
              handleSelectServer(
                getDefaultServerId(mediaType),
                availableServers[0]?.label
              )
            }
            onEpisodeChange={(sn, ep) => {
              if (sn) setActiveSeason(sn);
              setActiveEpisode(ep);
            }}
            onEnded={() => {
              if (nextEpHref && !nobarSync?.isGuest) {
                setAutoNextSec(10);
              }
            }}
            subtitleSheetOpen={subtitleSheetOpen}
            onSubtitleSheetOpenChange={setSubtitleSheetOpen}
            onSubtitleStatusChange={setSubtitleStatus}
            onRegisterFullscreen={(fn) => {
              toggleFullscreenRef.current = fn;
            }}
          />

          {autoNextSec !== null && nextEpHref && (
            <UpNextOverlay
              seconds={autoNextSec}
              title={resolvedTitle}
              nextEpisode={activeEpisode + 1}
              onPlayNow={() => {
                setAutoNextSec(null);
                router.push(nextEpHref);
              }}
              onCancel={() => setAutoNextSec(null)}
            />
          )}
        </div>

        {/* Server Switcher, Popup Shield, Theater & Quick Episode Bar */}
        <section
          aria-label="Player server and popup shield controls"
          className={cn(
            "liquid-glass-subtle mx-auto space-y-2.5 rounded-2xl px-4 py-3 transition-all duration-300",
            theaterMode ? "max-w-7xl" : "max-w-6xl"
          )}
        >
          <div className="flex flex-col justify-between gap-2.5 lg:flex-row lg:items-center">
            <div className="no-scrollbar flex flex-nowrap items-center gap-1.5 overflow-x-auto pb-1 pr-4 lg:flex-wrap lg:overflow-visible lg:pb-0 lg:pr-0 [mask-image:linear-gradient(to_right,black_88%,transparent_100%)] lg:[mask-image:none]">
              <span className="inline-flex shrink-0 items-center gap-1.5 pr-1 text-xs font-medium text-[#A1A1AA]">
                <Server className="h-3.5 w-3.5" strokeWidth={1.75} />
                Server:
              </span>
              {availableServers.map((server) => {
                const active = server.id === playerServer;
                return (
                  <button
                    key={server.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleSelectServer(server.id, server.label)}
                    className={cn(
                      "min-h-[40px] shrink-0 whitespace-nowrap rounded-xl px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF]",
                      active
                        ? "bg-[#F7F4EF] text-[#09090B]"
                        : "border border-white/[0.08] bg-[#1E1E24] text-[#A1A1AA] hover:text-[#FAFAFA]"
                    )}
                  >
                    {server.label}
                  </button>
                );
              })}
              {availableServers.length > 1 && (
                <button
                  type="button"
                  onClick={handleCycleServer}
                  className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-white/[0.08] bg-[#09090B] px-3 py-1.5 text-xs font-medium text-[#A1A1AA] transition-colors hover:border-white/20 hover:text-[#FAFAFA] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF]"
                >
                  <RefreshCw className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                  <span>{t.watch.tryNextServer}</span>
                </button>
              )}
            </div>

            <div className="no-scrollbar flex flex-nowrap items-center gap-1.5 overflow-x-auto pb-1 lg:flex-wrap lg:justify-end lg:overflow-visible lg:pb-0">
              {prevEpHref && (
                <Button asChild size="sm" variant="secondary" className="h-10">
                  <Link href={prevEpHref}>
                    <ChevronLeft className="h-4 w-4" strokeWidth={1.75} />
                    {t.watch.prevEp}
                  </Link>
                </Button>
              )}

              {nextEpHref && (
                <Button asChild size="sm" variant="secondary" className="h-10">
                  <Link href={nextEpHref}>
                    {t.watch.nextEp}
                    <ChevronRight className="h-4 w-4" strokeWidth={1.75} />
                  </Link>
                </Button>
              )}

              <button
                type="button"
                aria-pressed={theaterMode}
                onClick={() => setTheaterMode((prev) => !prev)}
                className={cn(
                  "inline-flex min-h-[40px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF]",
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
                <span>{t.watch.theater}</span>
              </button>

              {(mediaType === "movie" || mediaType === "tv") && (
                <>
                  <button
                    type="button"
                    aria-pressed={subtitleStatus.active}
                    onClick={() => setSubtitleSheetOpen(true)}
                    className={cn(
                      "inline-flex min-h-[40px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF]",
                      subtitleStatus.active
                        ? "border-[#E11D48]/50 bg-[#E11D48]/15 text-[#FDA4AF]"
                        : "border-white/[0.08] bg-[#1E1E24] text-[#A1A1AA] hover:text-[#FAFAFA]"
                    )}
                  >
                    <Captions className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                    <span>
                      Subtitle
                      {subtitleStatus.active && subtitleStatus.offsetSec !== 0
                        ? ` (${subtitleStatus.offsetSec > 0 ? "+" : ""}${subtitleStatus.offsetSec.toFixed(1)}s)`
                        : ""}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => toggleFullscreenRef.current?.()}
                    title="Fullscreen XarrStreams agar subtitle overlay tetap terlihat"
                    className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-white/[0.08] bg-[#1E1E24] px-3.5 py-1.5 text-xs font-medium text-[#A1A1AA] transition-colors hover:text-[#FAFAFA] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF]"
                  >
                    <Fullscreen className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                    <span>Fullscreen</span>
                  </button>
                </>
              )}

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
                    "inline-flex min-h-[40px] shrink-0 items-center gap-2 whitespace-nowrap rounded-xl border px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF]",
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
                  <span>
                    {t.watch.popupShield}:{" "}
                    {popupShield ? t.watch.popupShieldOn : t.watch.popupShieldOff}
                  </span>
                </button>
              ) : (
                <div className="inline-flex min-h-[40px] shrink-0 items-center gap-2 whitespace-nowrap rounded-xl border border-white/[0.06] bg-[#09090B]/60 px-3.5 py-1.5 text-xs text-[#A1A1AA]">
                  <ShieldOff className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                  <span>{t.watch.popupShieldAlternate}</span>
                </div>
              )}
            </div>
          </div>

          {currentServerConfig.supportsSandbox && popupShield && (
            <p className="text-xs text-[#A1A1AA]">{t.watch.popupShieldTip}</p>
          )}
          <p className="hidden text-[11px] text-[#71717A] sm:block">
            {t.watch.shortcutsHint}
          </p>
        </section>
        </div>

        <div className={cn("min-w-0 space-y-4", !nobarOpen && "hidden lg:sticky lg:top-6 lg:block")}>
        {nobarOpen && (
          <NobarPanel
            key={nobarInvite}
            mediaType={mediaType}
            id={id}
            season={mediaType === "tv" ? activeSeason : 1}
            episode={mediaType === "movie" ? 1 : activeEpisode}
            onNavigate={handleNobarNavigate}
            onSyncChange={setNobarSync}
            onClose={() => setNobarOpen(false)}
          />
        )}

        {/* Desktop Split-Pane Sticky Episode Selector (TV & Anime) */}
        {!theaterMode && mediaType === "tv" && (
          <aside className="hidden min-w-0 lg:block">
            <EpisodeSelector
              mode="tv"
              tvId={id}
              seasons={tvSeasons}
              currentSeason={activeSeason}
              currentEpisode={activeEpisode}
              episodes={tvEpisodes}
              onDownloadEpisode={(sn, ep) => {
                setDownloadTarget({ season: sn, episode: ep });
                setDownloadOpen(true);
              }}
              compact
            />
          </aside>
        )}

        {!theaterMode && mediaType === "anime" && !resolvedIsAnimeMovie && (
          <aside className="hidden min-w-0 lg:block">
            <EpisodeSelector
              mode="anime"
              animeId={id}
              totalEpisodes={resolvedTotalAnimeEpisodes}
              currentEpisode={activeEpisode}
              compact
            />
          </aside>
        )}
        </div>
      </div>

      {/* Action Bar */}
      <section className="liquid-glass-subtle mx-auto flex max-w-6xl flex-col justify-between gap-5 rounded-2xl p-5 md:flex-row md:items-center">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#A1A1AA] tabular-nums">
            <Badge variant="warm" className="uppercase">
              {mediaType}
            </Badge>
            {mediaType === "tv" && (
              <span className="font-medium text-[#FAFAFA]">
                {t.watch.seasonLabel} {activeSeason} · {t.watch.episodeLabel}{" "}
                {activeEpisode}
              </span>
            )}
            {mediaType === "anime" && !resolvedIsAnimeMovie && (
              <span className="font-medium text-[#FAFAFA]">
                {t.watch.episodeLabel} {activeEpisode}
              </span>
            )}
            {resolvedYear && <span>{resolvedYear}</span>}
            {resolvedRating > 0 && (
              <span className="inline-flex items-center gap-1 text-[#FACC15]">
                <Star className="h-3.5 w-3.5 fill-[#FACC15]" />
                {resolvedRating}
              </span>
            )}
            {resolvedStudio && <span>{resolvedStudio}</span>}
          </div>

          <h1 className="font-display text-2xl font-bold tracking-tight text-[#FAFAFA] sm:text-3xl">
            {resolvedTitle}
          </h1>
          {resolvedSubtitle &&
            resolvedSubtitle.trim().toLowerCase() !==
              resolvedTitle.trim().toLowerCase() && (
              <p className="text-xs text-[#A1A1AA]">{resolvedSubtitle}</p>
            )}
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
            onClick={() => {
              setDownloadTarget(null);
              setDownloadOpen(true);
            }}
          >
            <Download className="h-4 w-4" strokeWidth={1.75} />
            {t.watch.download}
          </Button>

          <Button
            type="button"
            variant="secondary"
            onClick={() => setNobarOpen(true)}
          >
            <Users className="h-4 w-4" strokeWidth={1.75} />
            {t.nobar.start}
          </Button>

          <Button
            type="button"
            variant="secondary"
            onClick={() => setTrailerOpen(true)}
          >
            <Clapperboard className="h-4 w-4" strokeWidth={1.75} />
            {t.watch.trailer}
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
            {inList ? t.watch.inMyList : t.watch.addToMyList}
          </Button>

          <Button
            type="button"
            variant="secondary"
            onClick={() => setPlaylistOpen(true)}
          >
            <ListPlus className="h-4 w-4" strokeWidth={1.75} />
            {t.watch.playlist}
          </Button>

          <Button
            type="button"
            variant="secondary"
            onClick={() => setShareCardOpen(true)}
          >
            <ImageDown className="h-4 w-4" strokeWidth={1.75} />
            {t.watch.shareCard}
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

          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => setShortcutsOpen(true)}
            aria-label="Keyboard shortcuts"
            title="Keyboard shortcuts (?)"
          >
            <Keyboard className="h-4 w-4" strokeWidth={1.75} />
          </Button>

          {savedTimeSec > 5 && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleShareAtTimestamp}
              className="tabular-nums"
            >
              <Clock className="h-3.5 w-3.5" strokeWidth={1.75} />
              {t.watch.shareTimestamp} {formatTimestamp(savedTimeSec)}
            </Button>
          )}
        </div>
      </section>

      {/* Synopsis + Genres */}
      <section className="mx-auto max-w-6xl space-y-3">
        <p className="max-w-4xl text-sm leading-relaxed text-[#A1A1AA] sm:text-base">
          {(resolvedOverview || t.watch.fallbackSynopsis)
            .replace(/\*\*([^*]+)\*\*/g, "$1")
            .replace(/\*([^*]+)\*/g, "$1")}
        </p>
        {resolvedGenres.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {resolvedGenres.map((g) => (
              <Badge key={g} variant="muted">
                {g}
              </Badge>
            ))}
          </div>
        )}
      </section>

      {/* Episode Selector (Mobile/Tablet or Theater Mode) */}
      {mediaType === "tv" && (
        <div
          className={cn(
            "mx-auto w-full min-w-0 max-w-6xl",
            !theaterMode && "lg:hidden"
          )}
        >
          <EpisodeSelector
            mode="tv"
            tvId={id}
            seasons={tvSeasons}
            currentSeason={activeSeason}
            currentEpisode={activeEpisode}
            episodes={tvEpisodes}
            onDownloadEpisode={(sn, ep) => {
              setDownloadTarget({ season: sn, episode: ep });
              setDownloadOpen(true);
            }}
          />
        </div>
      )}

      {mediaType === "anime" && !resolvedIsAnimeMovie && (
        <div
          className={cn(
            "mx-auto w-full min-w-0 max-w-6xl",
            !theaterMode && "lg:hidden"
          )}
        >
          <EpisodeSelector
            mode="anime"
            animeId={id}
            totalEpisodes={resolvedTotalAnimeEpisodes}
            currentEpisode={activeEpisode}
          />
        </div>
      )}

      {/* Anime Watch Order / Relations */}
      {mediaType === "anime" && resolvedRelations.length > 0 && (
        <section className="mx-auto max-w-6xl space-y-4">
          <h2 className="font-display text-lg font-semibold text-[#FAFAFA]">
            {t.watch.watchOrder}
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {resolvedRelations.map((rel) => (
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
        <CollectionSagaCard
          collection={collection}
          parts={collectionParts}
          currentMovieId={id}
        />
      )}

      {/* Personal Rating & Diary */}
      <PersonalRatingCard
        mediaKey={mediaKey}
        id={id}
        mediaType={mediaType}
        title={resolvedTitle}
        posterUrl={resolvedPosterUrl}
        year={resolvedYear}
      />

      {/* Cast */}
      <CastCarousel cast={cast} />

      {/* Community Reviews */}
      <ReviewsSection reviews={reviews} />

      {/* Recommendations */}
      {resolvedRecommendations.length > 0 && (
        <div className="-mx-4 sm:-mx-8">
          <MediaCarousel
            title={t.watch.moreLikeThis}
            items={resolvedRecommendations}
          />
        </div>
      )}

      <DownloadModal
        open={downloadOpen}
        onOpenChange={(open) => {
          setDownloadOpen(open);
          if (!open) setDownloadTarget(null);
        }}
        mediaType={mediaType}
        id={id}
        title={resolvedTitle}
        season={downloadTarget?.season ?? activeSeason}
        episode={downloadTarget?.episode ?? activeEpisode}
      />
      <TrailerModal
        open={trailerOpen}
        onOpenChange={setTrailerOpen}
        mediaType={mediaType}
        id={id}
        title={resolvedTitle}
      />

      <PlaylistPickerDialog
        open={playlistOpen}
        onOpenChange={setPlaylistOpen}
        mediaKey={mediaKey}
        title={resolvedTitle}
        playlists={playlists}
        onTogglePlaylistItem={handleTogglePlaylistItem}
        onCreatePlaylistAndAdd={handleCreatePlaylistAndAdd}
      />

      <ShareCardDialog
        open={shareCardOpen}
        onOpenChange={setShareCardOpen}
        mediaKey={mediaKey}
        mediaType={mediaType}
        title={resolvedTitle}
        year={resolvedYear}
        rating={resolvedRating}
        genres={resolvedGenres}
        posterUrl={resolvedPosterUrl}
      />

      <PlayerShortcutsDialog
        open={shortcutsOpen}
        onOpenChange={setShortcutsOpen}
        locale={locale}
      />
    </div>
  );
}
