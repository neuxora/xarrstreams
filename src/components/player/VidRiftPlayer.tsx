import * as React from "react";
import { AlertTriangle, Loader2, RefreshCw, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { AnikotoResolveResult } from "@/lib/anikoto";
import type { NobarServer } from "@/lib/nobar";
import {
  createPlayerLink,
  createProgressReader,
  reportGapSec,
  type PlaybackReport,
  type PlayerController,
} from "@/lib/player-link";
import {
  buildServerEmbedUrl,
  getDefaultServerId,
  isAnikotoServer,
  VIDRIFT_ORIGIN,
  type PlayerServerId,
} from "@/lib/servers";
import {
  awardLocalXp,
  getProgressForKey,
  getSubtitleOffsetForKey,
  getSubtitlePrefs,
  getUserSettings,
  markEpisodeWatched,
  saveContinueWatchingItem,
  saveSubtitleOffsetForKey,
  saveSubtitlePrefs,
  STORAGE_SYNC_EVENT,
} from "@/lib/storage";
import { useI18n } from "@/components/layout/LanguageProvider";
import { SubtitleOverlay } from "@/components/player/SubtitleOverlay";
import {
  SubtitleSyncSheet,
  type SubtitleStatus,
  type SubtitleView,
} from "@/components/player/SubtitleSyncSheet";
import {
  formatOffsetSec,
  type SubtitleCue,
  type SubtitleSize,
} from "@/lib/subtitles";
import type { MediaType, VidRiftMessage } from "@/types/media";

const anikotoResolveCache = new Map<string, AnikotoResolveResult>();

/** Penghubung ke nobar. Hanya bekerja di server dalam `NOBAR_SERVERS`. */
export interface PlayerSync {
  isGuest: boolean;
  /** Server host yang harus dipakai peserta. */
  server?: NobarServer;
  onReady(controller: PlayerController): void;
  onPlayback(playback: PlaybackReport): void;
  onClickRequired(): void;
}

const SYNC_POLL_MS = 2_000;
const LINK_POLL_MS = 1_000;
/** Megaplay melapor 4 kali per detik, jadi posisi disimpan tiap bergeser sejauh ini. */
const SAVE_STEP_SEC = 5;

interface VidRiftPlayerProps {
  sync?: PlayerSync;
  mediaType: MediaType;
  id: number;
  malId?: number | null;
  title: string;
  year?: string;
  backdropUrl: string | null;
  season?: number;
  episode?: number;
  isAnimeMovie?: boolean;
  dub?: boolean;
  downloadInPlayer?: boolean;
  serverId?: PlayerServerId;
  popupShield?: boolean;
  theaterMode?: boolean;
  /** Judul dan MAL ID asli masih dimuat, jadi sumber anime belum bisa dicari. */
  metadataPending?: boolean;
  fallbackServer?: { label: string; onSelect: () => void };
  onEpisodeChange?: (season: number | undefined, episode: number) => void;
  onEnded?: () => void;
  subtitleView?: SubtitleView;
  onSubtitleViewChange?: (view: SubtitleView) => void;
  /** Kolom di samping video tempat panel naskah ditempelkan. */
  subtitleSlot?: HTMLElement | null;
  onSubtitleStatusChange?: (status: SubtitleStatus) => void;
  onRegisterFullscreen?: (toggle: () => void) => void;
}

export function VidRiftPlayer({
  mediaType,
  id,
  malId,
  title,
  year,
  backdropUrl,
  season = 1,
  episode = 1,
  isAnimeMovie = false,
  dub = false,
  serverId,
  popupShield = false,
  theaterMode = false,
  metadataPending = false,
  fallbackServer,
  onEpisodeChange,
  onEnded,
  subtitleView = null,
  onSubtitleViewChange,
  subtitleSlot = null,
  onSubtitleStatusChange,
  onRegisterFullscreen,
  sync,
}: VidRiftPlayerProps) {
  const slotRef = React.useRef<HTMLDivElement>(null);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const { t } = useI18n();
  const iframeRef = React.useRef<HTMLIFrameElement>(null);
  const [isMiniActive, setIsMiniActive] = React.useState(false);
  const [miniDismissed, setMiniDismissed] = React.useState(false);

  React.useEffect(() => {
    setMiniDismissed(false);
  }, [mediaType, id, season, episode]);

  React.useEffect(() => {
    if (typeof window === "undefined" || theaterMode) {
      setIsMiniActive(false);
      return;
    }
    const slot = slotRef.current;
    if (!slot) return;
    const mq = window.matchMedia("(min-width: 1024px)");
    const onMqChange = () => {
      if (!mq.matches) setIsMiniActive(false);
    };
    mq.addEventListener("change", onMqChange);
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        const scrolledPastTop =
          !entry.isIntersecting && entry.boundingClientRect.bottom < 80;
        setIsMiniActive(mq.matches && scrolledPastTop);
      },
      { threshold: [0] }
    );
    observer.observe(slot);
    return () => {
      mq.removeEventListener("change", onMqChange);
      observer.disconnect();
    };
  }, [theaterMode]);

  const showMini = isMiniActive && !miniDismissed && !theaterMode;
  const sentResumeKeyRef = React.useRef<string>("");
  const lastXpTickAtRef = React.useRef<number>(Date.now());
  const awardedCompleteKeyRef = React.useRef<string>("");

  const mediaKey = `${mediaType}:${id}`;

  const trackPlaybackXp = React.useCallback(
    (ct: number, dur: number, completedEvent: boolean) => {
      const now = Date.now();
      if (ct > 30 && now - lastXpTickAtRef.current >= 300_000) {
        lastXpTickAtRef.current = now;
        awardLocalXp("watch_tick", title);
      }

      const completionKey = `${mediaKey}:${season}:${episode}`;
      const reachedNearEnd = dur > 60 && ct / dur >= 0.9;
      if (
        (completedEvent || reachedNearEnd) &&
        awardedCompleteKeyRef.current !== completionKey
      ) {
        awardedCompleteKeyRef.current = completionKey;
        awardLocalXp(
          mediaType === "movie" ? "movie_complete" : "episode_complete",
          mediaType === "movie" ? title : `${title} Ep ${episode}`
        );
      }
    },
    [episode, mediaKey, mediaType, season, title]
  );

  const [autoplay, setAutoplay] = React.useState(true);
  const [defaultSub, setDefaultSub] = React.useState("id");
  const [savedStartAt, setSavedStartAt] = React.useState(0);
  const [playerError, setPlayerError] = React.useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = React.useState(0);
  const [resolvedAsyncUrl, setResolvedAsyncUrl] = React.useState<string | null>(
    null
  );
  const [isResolvingServer, setIsResolvingServer] = React.useState(false);
  const notifiedDubFallbackRef = React.useRef<string>("");

  const subtitleOffsetKey =
    mediaType === "movie" ? mediaKey : `${mediaKey}:s${season}:e${episode}`;
  const [liveTimeSec, setLiveTimeSec] = React.useState(0);
  const [isPlaying, setIsPlaying] = React.useState(true);
  const [subtitleCues, setSubtitleCues] = React.useState<SubtitleCue[]>([]);
  const [subtitleLabel, setSubtitleLabel] = React.useState<string | null>(null);
  const [subtitleEnabled, setSubtitleEnabled] = React.useState(true);
  const [subtitleOffset, setSubtitleOffset] = React.useState(0);
  const [subtitleSize, setSubtitleSize] = React.useState<SubtitleSize>("md");
  const [subtitleLang, setSubtitleLang] = React.useState("id");

  React.useEffect(() => {
    const prefs = getSubtitlePrefs();
    setSubtitleSize(prefs.size);
    setSubtitleLang(prefs.lang);
    setSubtitleOffset(getSubtitleOffsetForKey(subtitleOffsetKey));
  }, [subtitleOffsetKey]);

  React.useEffect(() => {
    setSubtitleCues([]);
    setSubtitleLabel(null);
    setLiveTimeSec(0);
  }, [subtitleOffsetKey]);

  React.useEffect(() => {
    onSubtitleStatusChange?.({
      loaded: subtitleCues.length > 0,
      active: subtitleEnabled && subtitleCues.length > 0,
      offsetSec: subtitleOffset,
    });
  }, [onSubtitleStatusChange, subtitleCues.length, subtitleEnabled, subtitleOffset]);

  const handleSubtitleOffsetChange = React.useCallback(
    (nextOffset: number) => {
      const clamped = Math.max(-300, Math.min(300, Math.round(nextOffset * 10) / 10));
      setSubtitleOffset(clamped);
      saveSubtitleOffsetForKey(subtitleOffsetKey, clamped);
    },
    [subtitleOffsetKey]
  );

  const handleSubtitleSizeChange = React.useCallback(
    (nextSize: SubtitleSize) => {
      setSubtitleSize(nextSize);
      saveSubtitlePrefs({ size: nextSize, lang: subtitleLang });
    },
    [subtitleLang]
  );

  const handleSubtitleLangChange = React.useCallback(
    (nextLang: string) => {
      setSubtitleLang(nextLang);
      saveSubtitlePrefs({ size: subtitleSize, lang: nextLang });
    },
    [subtitleSize]
  );

  const handleToggleContainerFullscreen = React.useCallback(() => {
    if (document.fullscreenElement) {
      void document.exitFullscreen?.().catch(() => {});
    } else {
      void containerRef.current?.requestFullscreen?.().catch(() => {});
    }
  }, []);

  React.useEffect(() => {
    onRegisterFullscreen?.(handleToggleContainerFullscreen);
  }, [handleToggleContainerFullscreen, onRegisterFullscreen]);

  React.useEffect(() => {
    if (subtitleCues.length === 0) return;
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
      if (lower === "g") {
        const next = Math.round((subtitleOffset - 0.5) * 10) / 10;
        handleSubtitleOffsetChange(next);
        toast.info(`Subtitle offset: ${formatOffsetSec(next)}`);
      } else if (lower === "h") {
        const next = Math.round((subtitleOffset + 0.5) * 10) / 10;
        handleSubtitleOffsetChange(next);
        toast.info(`Subtitle offset: ${formatOffsetSec(next)}`);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    handleSubtitleOffsetChange,
    subtitleCues.length,
    subtitleOffset,
  ]);

  const effectiveServerId = serverId ?? getDefaultServerId(mediaType);
  const isAsyncServer =
    mediaType === "anime" && isAnikotoServer(effectiveServerId);
  const anikotoCacheKey = `${id}:${malId ?? ""}:${episode}:${dub ? "dub" : "sub"}`;
  const targetSignature = `${mediaType}:${id}:${season}:${episode}:${dub}:${effectiveServerId}:${reloadNonce}`;
  const sandboxValue =
    effectiveServerId !== "vidrift" && popupShield
      ? "allow-scripts allow-same-origin allow-forms allow-presentation"
      : undefined;

  React.useEffect(() => {
    const syncSettings = () => {
      const s = getUserSettings();
      setAutoplay(s.autoplay);
      setDefaultSub(s.defaultSub || "id");
    };
    syncSettings();
    window.addEventListener(STORAGE_SYNC_EVENT, syncSettings);
    return () => window.removeEventListener(STORAGE_SYNC_EVENT, syncSettings);
  }, []);

  React.useEffect(() => {
    setPlayerError(null);
    const urlT =
      typeof window !== "undefined"
        ? Number(new URLSearchParams(window.location.search).get("t"))
        : 0;
    if (Number.isFinite(urlT) && urlT > 5) {
      setSavedStartAt(Math.floor(urlT));
      return;
    }

    const saved = getProgressForKey(mediaKey);
    if (
      saved &&
      saved.currentTime > 5 &&
      (mediaType === "movie" ||
        (saved.episode === episode &&
          (mediaType !== "tv" || saved.season === season)))
    ) {
      setSavedStartAt(saved.currentTime);
    } else {
      setSavedStartAt(0);
    }
  }, [targetSignature, mediaKey, mediaType, season, episode]);

  const embedUrl = React.useMemo(() => {
    const brand = "XarrStreams";
    const brandColor = "E11D48";

    if (mediaType === "movie") {
      return buildServerEmbedUrl(
        effectiveServerId,
        { mediaType: "movie", id },
        {
          title,
          brand,
          brandColor,
          autoplay,
          sub: defaultSub,
          startAt: savedStartAt,
        }
      );
    }

    if (mediaType === "tv") {
      return buildServerEmbedUrl(
        effectiveServerId,
        { mediaType: "tv", id, season, episode },
        {
          title,
          brand,
          brandColor,
          autoplay,
          sub: defaultSub,
          startAt: savedStartAt,
        }
      );
    }

    return buildServerEmbedUrl(
      effectiveServerId,
      { mediaType: "anime", id, episode, isMovie: isAnimeMovie },
      {
        title,
        brand,
        brandColor,
        autoplay,
        dub,
        sub: defaultSub,
        startAt: savedStartAt,
        malId,
      }
    );
  }, [
    effectiveServerId,
    mediaType,
    id,
    title,
    season,
    episode,
    isAnimeMovie,
    autoplay,
    dub,
    defaultSub,
    savedStartAt,
    malId,
  ]);

  React.useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.origin === VIDRIFT_ORIGIN) {
        const data = event.data as VidRiftMessage | null;
        if (!data || typeof data !== "object" || typeof data.type !== "string") {
          return;
        }

        if (data.type === "vidrift:progress") {
          const ct = Number(data.currentTime || 0);
          const dur = Number(data.duration || 0);
          if (ct > 0) setLiveTimeSec(ct);
          const sn = data.season ?? season;
          const ep = data.episode ?? data.anilist?.episode ?? episode;
          if (ct > 0 || dur > 0) {
            saveContinueWatchingItem({
              key: mediaKey,
              id,
              malId: data.anilist?.mal ?? malId ?? undefined,
              mediaType,
              title,
              backdropPath: backdropUrl,
              season: mediaType === "tv" ? sn : undefined,
              episode: mediaType !== "movie" ? ep : undefined,
              currentTime: ct,
              duration: dur,
              updatedAt: Date.now(),
            });
            trackPlaybackXp(ct, dur, false);
          }
          return;
        }

        if (data.type === "vidrift:episode") {
          const nextSeason = data.season ?? season;
          const nextEp = data.episode ?? data.anilist?.episode ?? episode;
          if (mediaType === "tv" && data.tmdbId) {
            window.history.replaceState(
              null,
              "",
              `/watch/tv/${data.tmdbId}/${nextSeason}/${nextEp}`
            );
          } else if (mediaType === "anime" && data.anilist?.id) {
            window.history.replaceState(
              null,
              "",
              `/watch/anime/${data.anilist.id}/${nextEp}`
            );
          }
          onEpisodeChange?.(nextSeason, nextEp);
          return;
        }

        if (data.type === "vidrift:ended") {
          const sn = data.season ?? season;
          const ep = data.episode ?? data.anilist?.episode ?? episode;
          if (mediaType !== "movie") {
            const watchedKey = mediaType === "tv" ? `tv:${id}:s${sn}` : mediaKey;
            markEpisodeWatched(watchedKey, ep);
          }
          trackPlaybackXp(savedStartAt, savedStartAt, true);
          onEnded?.();
          return;
        }

        if (data.type === "vidrift:wont-play") {
          setPlayerError(
            data.reason || "Video source is currently unavailable. Try another server."
          );
          return;
        }

        if (data.type === "vidrift:fullscreen") {
          if (data.on) {
            void containerRef.current?.requestFullscreen?.().catch(() => {});
          } else if (document.fullscreenElement) {
            void document.exitFullscreen?.().catch(() => {});
          }
        }
        return;
      }
    };

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [
    backdropUrl,
    episode,
    id,
    malId,
    mediaKey,
    mediaType,
    onEnded,
    onEpisodeChange,
    savedStartAt,
    season,
    title,
    trackPlaybackXp,
  ]);

  React.useEffect(() => {
    if (!isAsyncServer) {
      setResolvedAsyncUrl(null);
      setIsResolvingServer(false);
      return;
    }

    if (metadataPending) {
      setIsResolvingServer(true);
      setResolvedAsyncUrl(null);
      setPlayerError(null);
      return;
    }

    const applyResolvedData = (data: AnikotoResolveResult) => {
      if (
        data.fellBackToSub &&
        notifiedDubFallbackRef.current !== anikotoCacheKey
      ) {
        notifiedDubFallbackRef.current = anikotoCacheKey;
        toast.info("DUB tidak tersedia di server ini, beralih ke SUB.");
      }

      const rawUrl =
        effectiveServerId === "anikoto_megaplay"
          ? data.megaplayUrl
          : data.vidtubeUrl;

      if (!rawUrl) {
        setResolvedAsyncUrl(null);
        setPlayerError(
          "Video source is currently unavailable on this mirror. Try another server."
        );
        return;
      }

      let finalUrl = rawUrl;
      if (autoplay) {
        try {
          const parsed = new URL(rawUrl);
          if (!parsed.searchParams.has("autostart")) {
            parsed.searchParams.set("autostart", "true");
          }
          finalUrl = parsed.toString();
        } catch {
          finalUrl = rawUrl;
        }
      }
      setPlayerError(null);
      setResolvedAsyncUrl(finalUrl);
    };

    const cached = anikotoResolveCache.get(anikotoCacheKey);
    if (cached) {
      setIsResolvingServer(false);
      applyResolvedData(cached);
      return;
    }

    const controller = new AbortController();
    setIsResolvingServer(true);
    setResolvedAsyncUrl(null);
    setPlayerError(null);

    const query = new URLSearchParams({
      title,
      episode: String(episode),
      dub: dub ? "1" : "0",
    });
    if (malId && malId > 0) {
      query.set("malId", String(malId));
    }
    if (year && /^\d{4}$/.test(year)) {
      query.set("year", year);
    }

    fetch(`/api/anime/anikoto?${query.toString()}`, {
      signal: controller.signal,
    })
      .then(async (res) => {
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        return (await res.json()) as AnikotoResolveResult;
      })
      .then((data) => {
        if (controller.signal.aborted) return;
        anikotoResolveCache.set(anikotoCacheKey, data);
        setIsResolvingServer(false);
        applyResolvedData(data);
      })
      .catch((err) => {
        if (controller.signal.aborted || err?.name === "AbortError") return;
        setIsResolvingServer(false);
        setResolvedAsyncUrl(null);
        setPlayerError(
          "Episode source could not be loaded from this server. Retry or switch server."
        );
      });

    return () => {
      controller.abort();
    };
  }, [
    anikotoCacheKey,
    autoplay,
    dub,
    effectiveServerId,
    episode,
    isAsyncServer,
    malId,
    metadataPending,
    reloadNonce,
    title,
    year,
  ]);

  React.useEffect(() => {
    if (!sync || effectiveServerId !== "vidrift") return;

    const post = (message: Record<string, unknown>) =>
      iframeRef.current?.contentWindow?.postMessage(message, VIDRIFT_ORIGIN);
    sync.onReady({
      play: () => post({ type: "vidrift:play" }),
      pause: () => post({ type: "vidrift:pause" }),
      seek: (seconds) => post({ type: "vidrift:resume", currentTime: seconds }),
    });

    const handleSync = (event: MessageEvent) => {
      if (event.origin !== VIDRIFT_ORIGIN) return;
      if (event.source !== iframeRef.current?.contentWindow) return;
      const data = event.data as VidRiftMessage | null;
      if (data?.type === "vidrift:paused" || data?.type === "vidrift:unpaused") {
        post({ type: "vidrift:get-state" });
      } else if (data?.type === "vidrift:command-error") {
        if (data.reason === "click-required") sync.onClickRequired();
      } else if (data?.type === "vidrift:state") {
        const playingEpisode = mediaType === "anime" ? data.anilist?.episode : data.episode;
        if (mediaType !== "movie" && playingEpisode && playingEpisode !== episode) return;
        if (mediaType === "tv" && data.season && data.season !== season) return;
        sync.onPlayback({
          playing: !data.paused,
          position: Number(data.currentTime) || 0,
          duration: Number(data.duration) || 0,
        });
      }
    };
    window.addEventListener("message", handleSync);

    // VidRift berhenti mengirim `progress` setelah seek mundur, jadi posisinya ditanyakan berkala.
    const poll = window.setInterval(() => {
      post({ type: "vidrift:get-state" });
      // Hanya host yang menentukan episode, jadi kartu episode berikutnya disembunyikan dari peserta.
      if (sync.isGuest) post({ type: "vidrift:nextup-info", next: null });
    }, SYNC_POLL_MS);
    return () => {
      window.removeEventListener("message", handleSync);
      window.clearInterval(poll);
    };
  }, [effectiveServerId, episode, mediaType, season, sync]);

  // `vidrift:progress` hanya datang tiap 5 detik, terlalu jarang untuk subtitle.
  const pollForSubtitles =
    effectiveServerId === "vidrift" && subtitleEnabled && subtitleCues.length > 0;
  React.useEffect(() => {
    if (!pollForSubtitles) return;
    const setNativeSubtitle = (subtitle: string) =>
      iframeRef.current?.contentWindow?.postMessage({ type: "vidrift:set", subtitle }, VIDRIFT_ORIGIN);
    let nativeSubtitle: string | null = null;
    const handleState = (event: MessageEvent) => {
      if (event.origin !== VIDRIFT_ORIGIN) return;
      if (event.source !== iframeRef.current?.contentWindow) return;
      const data = event.data as VidRiftMessage | null;
      if (data?.type !== "vidrift:state") return;
      setIsPlaying(!data.paused);
      setLiveTimeSec(Number(data.currentTime) || 0);
      // Sub bawaan dimatikan sekali supaya tidak bertumpuk. Kalau penonton menyalakannya lagi, biarkan.
      if (!nativeSubtitle && data.subtitle && data.subtitle !== "off") {
        nativeSubtitle = data.subtitle;
        setNativeSubtitle("off");
      }
    };
    window.addEventListener("message", handleState);
    const poll = window.setInterval(() => {
      iframeRef.current?.contentWindow?.postMessage({ type: "vidrift:get-state" }, VIDRIFT_ORIGIN);
    }, 1000);
    return () => {
      window.removeEventListener("message", handleState);
      window.clearInterval(poll);
      if (nativeSubtitle) setNativeSubtitle(nativeSubtitle);
      setIsPlaying(true);
    };
  }, [pollForSubtitles]);

  const iframeSrc = isAsyncServer ? resolvedAsyncUrl : embedUrl;
  const iframeKey = `${reloadNonce}:${effectiveServerId}:${Boolean(sandboxValue)}`;
  React.useEffect(() => {
    setLiveTimeSec(0);
    setIsPlaying(true);
  }, [iframeKey]);

  const syncRef = React.useRef(sync);
  syncRef.current = sync;
  const link = React.useMemo(() => {
    if (!iframeSrc) return null;
    const { origin } = new URL(iframeSrc);
    const controls = createPlayerLink(effectiveServerId, (message) =>
      iframeRef.current?.contentWindow?.postMessage(message, origin)
    );
    // iframeKey ikut di sini supaya status lama tidak terbawa ke iframe baru.
    return controls && { controls, origin, iframeKey };
  }, [effectiveServerId, iframeKey, iframeSrc]);

  // Status dicatat sejak awal, karena player yang sedang pause tidak mengirim apa pun saat nobar dimulai.
  React.useEffect(() => {
    if (!link) return;
    const handleLink = (event: MessageEvent) => {
      if (event.origin !== link.origin) return;
      if (event.source !== iframeRef.current?.contentWindow) return;
      const playback = link.controls.read(event.data);
      if (playback) syncRef.current?.onPlayback(playback);
    };
    window.addEventListener("message", handleLink);
    return () => window.removeEventListener("message", handleLink);
  }, [link]);

  React.useEffect(() => {
    if (!link || !sync) return;
    sync.onReady(link.controls);
    const poll = window.setInterval(() => {
      const playback = link.controls.poll();
      if (playback) sync.onPlayback(playback);
    }, LINK_POLL_MS);
    return () => window.clearInterval(poll);
  }, [link, sync]);

  const progress = React.useMemo(() => {
    if (!iframeSrc || effectiveServerId === "vidrift") return null;
    return {
      read: createProgressReader(effectiveServerId),
      origin: new URL(iframeSrc).origin,
      iframeKey,
      savedAt: -Infinity,
      resumed: false,
    };
  }, [effectiveServerId, iframeKey, iframeSrc]);

  React.useEffect(() => {
    if (!progress) return;
    const handleProgress = (event: MessageEvent) => {
      if (event.origin !== progress.origin) return;
      if (event.source !== iframeRef.current?.contentWindow) return;
      const now = progress.read(event.data);
      if (!now) return;

      // Vidly dan 1337embed menerima posisi awal lewat URL. Saat nobar, posisi mengikuti ruang.
      if (!progress.resumed) {
        progress.resumed = true;
        if (link && !syncRef.current && savedStartAt > 5 && savedStartAt < now.duration * 0.95) {
          link.controls.seek(savedStartAt);
          return;
        }
      }

      setLiveTimeSec(now.position);
      setIsPlaying(!now.paused);
      trackPlaybackXp(now.position, now.duration, now.ended);
      const playedSeason = now.season ?? season;
      const playedEpisode = now.episode ?? episode;
      if (now.ended || Math.abs(now.position - progress.savedAt) >= SAVE_STEP_SEC) {
        progress.savedAt = now.position;
        saveContinueWatchingItem({
          key: mediaKey,
          id,
          malId: malId ?? undefined,
          mediaType,
          title,
          backdropPath: backdropUrl,
          season: mediaType === "tv" ? playedSeason : undefined,
          episode: mediaType !== "movie" ? playedEpisode : undefined,
          currentTime: now.position,
          duration: now.duration,
          updatedAt: Date.now(),
        });
      }
      if (now.ended) {
        if (mediaType !== "movie") {
          markEpisodeWatched(mediaType === "tv" ? `tv:${id}:s${playedSeason}` : mediaKey, playedEpisode);
        }
        onEnded?.();
      }
    };
    window.addEventListener("message", handleProgress);
    return () => window.removeEventListener("message", handleProgress);
  }, [
    backdropUrl,
    episode,
    id,
    link,
    malId,
    mediaKey,
    mediaType,
    onEnded,
    progress,
    savedStartAt,
    season,
    title,
    trackPlaybackXp,
  ]);

  const handleIframeLoad = React.useCallback(() => {
    if (
      effectiveServerId === "vidrift" &&
      savedStartAt > 5 &&
      sentResumeKeyRef.current !== targetSignature
    ) {
      sentResumeKeyRef.current = targetSignature;
      iframeRef.current?.contentWindow?.postMessage(
        { type: "vidrift:resume", currentTime: Math.floor(savedStartAt) },
        VIDRIFT_ORIGIN
      );
    }
  }, [effectiveServerId, savedStartAt, targetSignature]);

  return (
    <div ref={slotRef}>
      <div ref={containerRef} className={showMini ? "stage mini" : "stage"}>
        {showMini && (
          <button
            type="button"
            className="shut"
            onClick={() => setMiniDismissed(true)}
            aria-label={t.watch.miniPlayerClose}
          >
            <X className="h-5 w-5" />
          </button>
        )}
        {isAsyncServer && isResolvingServer && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#09090B]">
            <Loader2 className="h-8 w-8 animate-spin text-[#E11D48]" />
            <p className="text-xs font-medium text-[#A1A1AA]">
              Memuat sumber video...
            </p>
          </div>
        )}

        {iframeSrc && (
          <iframe
            key={iframeKey}
            ref={iframeRef}
            src={iframeSrc}
            title={`${title} video player`}
            onLoad={handleIframeLoad}
            sandbox={sandboxValue}
            className={`absolute inset-0 h-full w-full border-0 ${
              subtitleView === "pick" ? "max-sm:pointer-events-none max-sm:opacity-0" : ""
            }`}
            allowFullScreen
            allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
            referrerPolicy="strict-origin-when-cross-origin"
          />
        )}

        <SubtitleOverlay
          cues={subtitleCues}
          currentTimeSec={liveTimeSec}
          playing={isPlaying}
          reportGapSec={reportGapSec(effectiveServerId)}
          offsetSec={subtitleOffset}
          size={subtitleSize}
          enabled={subtitleEnabled && !playerError}
        />

        {playerError && (
          <div className="absolute inset-x-4 bottom-4 flex flex-col items-start justify-between gap-3 rounded-xl border border-white/10 bg-[#121215]/95 p-4 backdrop-blur-xl sm:flex-row sm:items-center">
            <div className="flex items-center gap-2.5 text-sm text-[#FAFAFA]">
              <AlertTriangle className="h-4 w-4 shrink-0 text-[#FACC15]" />
              <span>{playerError}</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() => {
                  if (isAsyncServer) {
                    anikotoResolveCache.delete(anikotoCacheKey);
                  }
                  setPlayerError(null);
                  setReloadNonce((n) => n + 1);
                }}
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Retry
              </Button>
              {fallbackServer && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={fallbackServer.onSelect}
                >
                  Switch to {fallbackServer.label}
                </Button>
              )}
            </div>
          </div>
        )}
      </div>

      {onSubtitleViewChange && (
        <SubtitleSyncSheet
          view={subtitleView}
          onViewChange={onSubtitleViewChange}
          slot={subtitleSlot}
          mediaType={mediaType}
          id={id}
          title={title}
          season={season}
          episode={episode}
          activeLabel={subtitleLabel}
          cues={subtitleCues}
          enabled={subtitleEnabled}
          onEnabledChange={setSubtitleEnabled}
          offsetSec={subtitleOffset}
          onOffsetChange={handleSubtitleOffsetChange}
          size={subtitleSize}
          onSizeChange={handleSubtitleSizeChange}
          lang={subtitleLang}
          onLangChange={handleSubtitleLangChange}
          onLoadCues={(cues, label) => {
            setSubtitleCues(cues);
            setSubtitleLabel(label);
          }}
          onClearCues={() => {
            setSubtitleCues([]);
            setSubtitleLabel(null);
            toast.info("Subtitle overlay dihapus.");
          }}
          currentTimeSec={liveTimeSec}
          playing={isPlaying}
          reportGapSec={reportGapSec(effectiveServerId)}
          backdropUrl={backdropUrl}
        />
      )}
    </div>
  );
}
