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
  Share2,
  ShieldCheck,
  ShieldOff,
  Star,
  Users,
} from "lucide-react";
import * as Tabs from "@radix-ui/react-tabs";
import { toast } from "sonner";
import type { SubtitleStatus, SubtitleView } from "@/components/player/SubtitleSyncSheet";
import { VidRiftPlayer, type PlayerSync } from "@/components/player/VidRiftPlayer";
import { EpisodeSelector } from "@/components/player/EpisodeSelector";
import { CastCarousel } from "@/components/player/CastCarousel";
import { CollectionSagaCard } from "@/components/player/CollectionSagaCard";
import { PersonalRatingCard } from "@/components/player/PersonalRatingCard";
import { ReviewsSection } from "@/components/player/ReviewsSection";
import { UpNextOverlay } from "@/components/player/UpNextOverlay";
import { MediaCard } from "@/components/media/MediaCard";
import { QuickPreviewSheet } from "@/components/media/QuickPreviewSheet";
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
import { isNobarServer, roomFromHash } from "@/lib/nobar";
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
  getUserSettings,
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
  logoUrl?: string | null;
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
  metadataPending?: boolean;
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
  logoUrl = null,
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
  metadataPending = false,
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
  const [subtitleView, setSubtitleView] = React.useState<SubtitleView>(null);
  const subtitleButtonRef = React.useRef<HTMLButtonElement>(null);
  const changeSubtitleView = React.useCallback((view: SubtitleView) => {
    setSubtitleView(view);
    // Tombol yang barusan ditekan ikut hilang bersama panelnya.
    if (view === null) subtitleButtonRef.current?.focus();
  }, []);
  const [subtitleSlot, setSubtitleSlot] = React.useState<HTMLElement | null>(null);
  const [subtitleStatus, setSubtitleStatus] = React.useState<SubtitleStatus>({
    loaded: false,
    active: false,
    offsetSec: 0,
  });
  const scriptOpen = subtitleView !== null && subtitleStatus.loaded;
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
  const [stage, setStage] = React.useState<HTMLDivElement | null>(null);
  const [ambientGlow, setAmbientGlow] = React.useState(true);
  const [logoFailed, setLogoFailed] = React.useState(false);
  const [narrow, setNarrow] = React.useState(false);
  const [tab, setTab] = React.useState("story");
  const [previewItem, setPreviewItem] = React.useState<MediaItem | null>(null);
  const roomRef = React.useRef<HTMLElement>(null);
  const detailRef = React.useRef<HTMLElement>(null);
  const panelRef = React.useRef<HTMLDivElement>(null);
  const [savedTimeSec, setSavedTimeSec] = React.useState(0);
  const [hydratedAnime, setHydratedAnime] = React.useState<AnimeDetail | null>(
    null
  );

  const availableServers = React.useMemo(
    () => getAvailableServers(mediaType),
    [mediaType]
  );
  // Peserta memakai server host. Server yang tidak bisa dikendalikan diganti VidRift selama nobar.
  const nobarServer = nobarSync?.server ?? (isNobarServer(activeServer) ? activeServer : "vidrift");
  const playerServer: PlayerServerId = nobarSync ? nobarServer : activeServer;
  const isServerLocked = (server: PlayerServerId) =>
    Boolean(nobarSync && (nobarSync.isGuest || !isNobarServer(server)));
  const currentServerConfig =
    availableServers.find((s) => s.id === playerServer) || availableServers[0];
  const fallbackServer = availableServers.find(
    (s) => s.id !== playerServer && !isServerLocked(s.id)
  );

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
      if (nobarSync?.isGuest) {
        toast.info(t.nobar.serverFollowsHost);
        return;
      }
      if (nobarSync && !isNobarServer(nextServerId)) {
        toast.info(t.nobar.serverUnsupported);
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
    const choices = nobarSync
      ? availableServers.filter((s) => isNobarServer(s.id))
      : availableServers;
    if (choices.length <= 1) return;
    const currentIdx = choices.findIndex((s) => s.id === playerServer);
    const next = choices[(currentIdx + 1) % choices.length];
    if (next) {
      handleSelectServer(next.id, next.label);
    }
  }, [availableServers, handleSelectServer, nobarSync, playerServer]);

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

  // Latar mengikuti judul saga yang disorot. Gambar lama tetap di bawah selama yang baru menyapu masuk.
  const [hoverArts, setHoverArts] = React.useState<{ n: number; url: string }[]>(
    []
  );
  const arts =
    hoverArts.length > 0
      ? hoverArts
      : resolvedBackdropUrl
        ? [{ n: 0, url: resolvedBackdropUrl }]
        : [];
  const showArt = (url: string | null | undefined) => {
    const last = arts[arts.length - 1];
    if (!url || url === last?.url) return;
    setHoverArts([...(last ? [last] : []), { n: (last?.n ?? 0) + 1, url }]);
  };

  const handleTabChange = (next: string) => {
    setTab(next);
    showArt(resolvedBackdropUrl);
    const top = narrow
      ? (panelRef.current?.getBoundingClientRect().top ?? 0) - 62
      : (detailRef.current?.getBoundingClientRect().top ?? 0);
    if (top < 0) window.scrollBy({ top, behavior: "instant" });
  };

  React.useEffect(() => {
    const readSettings = () => setAmbientGlow(getUserSettings().ambientGlow);
    const mq = window.matchMedia("(max-width: 860px)");
    const onMq = () => setNarrow(mq.matches);
    readSettings();
    onMq();
    window.addEventListener(STORAGE_SYNC_EVENT, readSettings);
    mq.addEventListener("change", onMq);
    return () => {
      window.removeEventListener(STORAGE_SYNC_EVENT, readSettings);
      mq.removeEventListener("change", onMq);
    };
  }, []);

  // Dock menyingkir selama kursi dan obrolan nobar, atau naskah subtitle, masih di layar.
  React.useEffect(() => {
    const room = roomRef.current;
    if ((!nobarOpen && !scriptOpen) || !room) return;
    const observer = new IntersectionObserver(
      ([entry]) =>
        document.body.classList.toggle("nobar-on", Boolean(entry?.isIntersecting)),
      { rootMargin: "0px 0px -60% 0px" }
    );
    observer.observe(room);
    return () => {
      observer.disconnect();
      document.body.classList.remove("nobar-on");
    };
  }, [nobarOpen, scriptOpen]);

  const isSeries =
    mediaType === "tv" || (mediaType === "anime" && !resolvedIsAnimeMovie);
  const nextInfo = tvEpisodes.find(
    (item) => item.episodeNumber === activeEpisode + 1
  );
  const openDownload = (target: { season: number; episode: number } | null) => {
    setDownloadTarget(target);
    setDownloadOpen(true);
  };

  const episodes = isSeries ? (
    mediaType === "tv" ? (
      <EpisodeSelector
        mode="tv"
        tvId={id}
        seasons={tvSeasons}
        currentSeason={activeSeason}
        currentEpisode={activeEpisode}
        episodes={tvEpisodes}
        onDownloadEpisode={(sn, ep) => openDownload({ season: sn, episode: ep })}
      />
    ) : (
      <EpisodeSelector
        mode="anime"
        animeId={id}
        totalEpisodes={resolvedTotalAnimeEpisodes}
        currentEpisode={activeEpisode}
      />
    )
  ) : null;

  const tabs = [
    { id: "story", label: t.watch.tabStory },
    cast.length > 0 && { id: "cast", label: t.watch.tabCast },
    mediaType === "movie" &&
      collection && { id: "saga", label: t.watch.tabSaga },
    mediaType === "anime" &&
      resolvedRelations.length > 0 && { id: "order", label: t.watch.tabOrder },
    reviews.length > 0 && { id: "reviews", label: t.watch.tabReviews },
    { id: "notes", label: t.watch.tabNotes },
    resolvedRecommendations.length > 0 && {
      id: "similar",
      label: t.watch.tabSimilar,
    },
  ].filter((tab) => tab !== false && tab !== null);

  return (
    <div className={cn("watch", theaterMode && "theater")}>
      <section ref={roomRef} className="room">
        {ambientGlow && resolvedBackdropUrl && (
          <div className="wash" aria-hidden="true">
            <img src={resolvedBackdropUrl} alt="" />
          </div>
        )}

        <div className={cn("duo", nobarOpen && "nb", scriptOpen && "nk")}>
          <div ref={setStage} className="hold">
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
              metadataPending={metadataPending}
              fallbackServer={
                fallbackServer && {
                  label: fallbackServer.label,
                  // Tidak disimpan sebagai pilihan, karena yang gagal hanya judul ini.
                  onSelect: () => setActiveServer(fallbackServer.id),
                }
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
              subtitleView={subtitleView}
              onSubtitleViewChange={changeSubtitleView}
              subtitleSlot={subtitleSlot}
              onSubtitleStatusChange={setSubtitleStatus}
              onRegisterFullscreen={(fn) => {
                toggleFullscreenRef.current = fn;
              }}
            />

            {autoNextSec !== null && nextEpHref && (
              <UpNextOverlay
                seconds={autoNextSec}
                title={nextInfo?.name || resolvedTitle}
                stillUrl={nextInfo?.stillUrl}
                nextEpisode={activeEpisode + 1}
                onPlayNow={() => {
                  setAutoNextSec(null);
                  router.push(nextEpHref);
                }}
                onCancel={() => setAutoNextSec(null)}
              />
            )}
          </div>

          {nobarOpen ? (
            <NobarPanel
              key={nobarInvite}
              mediaType={mediaType}
              id={id}
              season={mediaType === "tv" ? activeSeason : 1}
              episode={mediaType === "movie" ? 1 : activeEpisode}
              server={nobarServer}
              stage={stage}
              episodes={episodes}
              onNavigate={handleNobarNavigate}
              onSyncChange={setNobarSync}
              onClose={() => setNobarOpen(false)}
            />
          ) : (
            episodes && (
              <aside className="sep" aria-label={t.watch.episodeLabel}>
                {episodes}
              </aside>
            )
          )}

          {scriptOpen && (
            <aside ref={setSubtitleSlot} className="sep scp" aria-label="Subtitle" />
          )}
        </div>

        <section
          aria-label="Player server and popup shield controls"
          className="under"
        >
          <div className="ctl">
            <div>
              <div
                role="group"
                aria-label="Server"
                className="srv"
              >
                <span>Server</span>
                {availableServers.map((server, index) => (
                  <button
                    key={server.id}
                    type="button"
                    aria-label={server.label}
                    title={server.label}
                    aria-pressed={server.id === playerServer}
                    aria-disabled={isServerLocked(server.id)}
                    onClick={() => handleSelectServer(server.id, server.label)}
                  >
                    {index + 1}
                  </button>
                ))}
              </div>
              {availableServers.length > 1 && (
                <button type="button" className="act" onClick={handleCycleServer}>
                  <RefreshCw strokeWidth={1.75} />
                  {t.watch.tryNextServer}
                </button>
              )}
            </div>

            <div>
              <button
                type="button"
                className="act"
                aria-expanded={nobarOpen}
                onClick={() => setNobarOpen(true)}
              >
                <Users strokeWidth={1.75} />
                {t.nobar.start}
              </button>

              {prevEpHref && (
                <Link href={prevEpHref} className="act">
                  <ChevronLeft strokeWidth={1.75} />
                  {t.watch.prevEp}
                </Link>
              )}
              {nextEpHref && (
                <Link href={nextEpHref} className="act">
                  {t.watch.nextEp}
                  <ChevronRight strokeWidth={1.75} />
                </Link>
              )}

              <button
                type="button"
                className="act"
                aria-pressed={theaterMode}
                onClick={() => setTheaterMode((prev) => !prev)}
              >
                {theaterMode ? (
                  <Minimize2 strokeWidth={1.75} />
                ) : (
                  <Maximize2 strokeWidth={1.75} />
                )}
                {t.watch.theater}
              </button>

              <button
                type="button"
                className="act"
                ref={subtitleButtonRef}
                aria-pressed={subtitleStatus.active}
                aria-expanded={subtitleView !== null}
                onClick={() =>
                  setSubtitleView(
                    !subtitleStatus.loaded ? "pick" : scriptOpen ? null : "script"
                  )
                }
              >
                <Captions strokeWidth={1.75} />
                <span className="num">
                  Subtitle
                  {subtitleStatus.active && subtitleStatus.offsetSec !== 0
                    ? ` (${subtitleStatus.offsetSec > 0 ? "+" : ""}${subtitleStatus.offsetSec.toFixed(1)}s)`
                    : ""}
                </span>
              </button>
              <button
                type="button"
                className="act"
                onClick={() => toggleFullscreenRef.current?.()}
                title={t.watch.fullscreenTip}
              >
                <Fullscreen strokeWidth={1.75} />
                {t.watch.fullscreen}
              </button>

              {currentServerConfig.supportsSandbox ? (
                <button
                  type="button"
                  className="act"
                  aria-pressed={popupShield}
                  onClick={() => {
                    const next = !popupShield;
                    setPopupShield(next);
                    toast.success(
                      next
                        ? t.watch.popupShieldEnabled
                        : t.watch.popupShieldDisabled
                    );
                  }}
                >
                  {popupShield ? (
                    <ShieldCheck strokeWidth={1.75} />
                  ) : (
                    <ShieldOff strokeWidth={1.75} />
                  )}
                  {t.watch.popupShield}:{" "}
                  {popupShield ? t.watch.popupShieldOn : t.watch.popupShieldOff}
                </button>
              ) : (
                <span className="act dim">
                  <ShieldOff strokeWidth={1.75} />
                  {t.watch.popupShieldAlternate}
                </span>
              )}

              <button
                type="button"
                className="act"
                onClick={() => setShortcutsOpen(true)}
              >
                <Keyboard strokeWidth={1.75} />
                {t.watch.shortcuts}
              </button>
            </div>
          </div>

          {currentServerConfig.supportsSandbox && popupShield && (
            <p className="dim">{t.watch.popupShieldTip}</p>
          )}
          <p className="keys">{t.watch.shortcutsHint}</p>
        </section>
      </section>

      <section ref={detailRef} className="det">
        <div className="bgw" aria-hidden="true">
          <div className="bg">
            {arts.map((art) => (
              <img key={art.n} src={art.url} alt="" />
            ))}
          </div>
        </div>

        <Tabs.Root
          className="menu"
          orientation={narrow ? "horizontal" : "vertical"}
          value={tab}
          onValueChange={handleTabChange}
        >
          <div className="left">
            {logoUrl && !logoFailed ? (
              <h1 className="logo">
                <img
                  src={logoUrl}
                  alt={resolvedTitle}
                  onError={() => setLogoFailed(true)}
                />
              </h1>
            ) : (
              <h1 className="ttl">{resolvedTitle}</h1>
            )}

            <p className="facts num">
              <span>
                {mediaType === "anime"
                  ? "Anime"
                  : mediaType === "tv"
                    ? t.watch.kindSeries
                    : t.watch.kindMovie}
              </span>
              {isSeries && (
                <span>
                  {mediaType === "tv" &&
                    `${t.watch.seasonLabel} ${activeSeason}, `}
                  {t.watch.episodeLabel} {activeEpisode}
                </span>
              )}
              {resolvedYear && <span>{resolvedYear}</span>}
              {resolvedRating > 0 && (
                <span>
                  <Star aria-hidden="true" />
                  {resolvedRating}
                </span>
              )}
              {resolvedStudio && <span>{resolvedStudio}</span>}
            </p>

            <Tabs.List className="tabs" aria-label={resolvedTitle}>
              {tabs.map((item) => (
                <Tabs.Trigger key={item.id} value={item.id}>
                  {item.label}
                </Tabs.Trigger>
              ))}
            </Tabs.List>
          </div>

          <div ref={panelRef} className="right">
            <div className="acts">
              {mediaType === "anime" && (
                <div role="group" aria-label="Audio" className="audio">
                  <button
                    type="button"
                    onClick={() => setDub(false)}
                    aria-pressed={!dub}
                  >
                    SUB
                  </button>
                  <button
                    type="button"
                    onClick={() => setDub(true)}
                    aria-pressed={dub}
                  >
                    DUB
                  </button>
                </div>
              )}
              <button
                type="button"
                className="act"
                onClick={() => openDownload(null)}
              >
                <Download strokeWidth={1.75} />
                {t.watch.download}
              </button>
              <button
                type="button"
                className="act"
                onClick={() => setTrailerOpen(true)}
              >
                <Clapperboard strokeWidth={1.75} />
                {t.watch.trailer}
              </button>
              <button type="button" className="act" onClick={handleToggleMyList}>
                {inList ? (
                  <Check strokeWidth={2.25} />
                ) : (
                  <Bookmark strokeWidth={1.75} />
                )}
                {inList ? t.watch.inMyList : t.watch.addToMyList}
              </button>
              <button
                type="button"
                className="act"
                onClick={() => setPlaylistOpen(true)}
              >
                <ListPlus strokeWidth={1.75} />
                {t.watch.playlist}
              </button>
              <button
                type="button"
                className="act"
                onClick={() => setShareCardOpen(true)}
              >
                <ImageDown strokeWidth={1.75} />
                {t.watch.shareCard}
              </button>
              <button type="button" className="act" onClick={handleShare}>
                <Share2 strokeWidth={1.75} />
                {t.watch.copyLink}
              </button>
              {savedTimeSec > 5 && (
                <button
                  type="button"
                  className="act num"
                  onClick={handleShareAtTimestamp}
                >
                  <Clock strokeWidth={1.75} />
                  {t.watch.shareTimestamp} {formatTimestamp(savedTimeSec)}
                </button>
              )}
            </div>

            <Tabs.Content value="story" className="pn">
              {resolvedSubtitle &&
                resolvedSubtitle.trim().toLowerCase() !==
                  resolvedTitle.trim().toLowerCase() && (
                  <p className="dim">{resolvedSubtitle}</p>
                )}
              <p className="syn">
                {(resolvedOverview || t.watch.fallbackSynopsis)
                  .replace(/\*\*([^*]+)\*\*/g, "$1")
                  .replace(/\*([^*]+)\*/g, "$1")}
              </p>
              {resolvedGenres.length > 0 && (
                <ul className="gen">
                  {resolvedGenres.map((g) => (
                    <li key={g}>{g}</li>
                  ))}
                </ul>
              )}
            </Tabs.Content>

            <Tabs.Content value="cast" className="pn">
              <CastCarousel cast={cast} />
            </Tabs.Content>

            {collection && (
              <Tabs.Content value="saga" className="pn">
                <CollectionSagaCard
                  collection={collection}
                  parts={collectionParts}
                  currentMovieId={id}
                  onPreview={showArt}
                />
              </Tabs.Content>
            )}

            <Tabs.Content value="order" className="pn">
              <ul className="sg">
                {resolvedRelations.map((rel) => (
                  <li key={`${rel.relationType}-${rel.id}`}>
                    <Link href={`/watch/anime/${rel.id}/1`}>
                      <i>
                        {rel.coverUrl && (
                          <img src={rel.coverUrl} alt="" loading="lazy" />
                        )}
                      </i>
                      <span>
                        <b>{rel.title}</b>
                        <span className="facts dim num">
                          <span className="capitalize">
                            {rel.relationType.replaceAll("_", " ").toLowerCase()}
                          </span>
                          <span>{rel.format || "ANIME"}</span>
                          {rel.episodes ? (
                            <span>
                              {rel.episodes} {t.watch.episodeLabel.toLowerCase()}
                            </span>
                          ) : null}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </Tabs.Content>

            <Tabs.Content value="reviews" className="pn">
              <ReviewsSection reviews={reviews} />
            </Tabs.Content>

            <Tabs.Content value="notes" className="pn">
              <PersonalRatingCard
                mediaKey={mediaKey}
                id={id}
                mediaType={mediaType}
                title={resolvedTitle}
                posterUrl={resolvedPosterUrl}
                year={resolvedYear}
              />
            </Tabs.Content>

            <Tabs.Content value="similar" className="pn">
              <div className="rw">
                {resolvedRecommendations.map((item) => (
                  <MediaCard
                    key={item.key}
                    item={item}
                    onQuickPreview={setPreviewItem}
                  />
                ))}
              </div>
            </Tabs.Content>
          </div>
        </Tabs.Root>
      </section>

      <QuickPreviewSheet
        item={previewItem}
        open={Boolean(previewItem)}
        onOpenChange={(open) => {
          if (!open) setPreviewItem(null);
        }}
      />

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
        posterUrl={resolvedPosterUrl}
      />
      <TrailerModal
        open={trailerOpen}
        onOpenChange={setTrailerOpen}
        mediaType={mediaType}
        id={id}
        title={resolvedTitle}
        artUrl={resolvedBackdropUrl}
      />
      <PlaylistPickerDialog
        open={playlistOpen}
        onOpenChange={setPlaylistOpen}
        mediaKey={mediaKey}
        title={resolvedTitle}
        playlists={playlists}
        posterUrl={resolvedPosterUrl}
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
        artUrl={resolvedBackdropUrl}
      />
    </div>
  );
}
