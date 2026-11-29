"use client";

import * as React from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { VIDRIFT_ORIGIN } from "@/lib/vidrift";
import {
  buildServerEmbedUrl,
  VIDY_ORIGINS,
  type PlayerServerId,
} from "@/lib/servers";
import {
  getProgressForKey,
  getUserSettings,
  markEpisodeWatched,
  saveContinueWatchingItem,
  STORAGE_SYNC_EVENT,
} from "@/lib/storage";
import type { MediaType, VidRiftMessage } from "@/types/media";

interface VidRiftPlayerProps {
  mediaType: MediaType;
  id: number;
  malId?: number | null;
  title: string;
  backdropUrl: string | null;
  season?: number;
  episode?: number;
  isAnimeMovie?: boolean;
  dub?: boolean;
  downloadInPlayer?: boolean;
  serverId?: PlayerServerId;
  popupShield?: boolean;
  theaterMode?: boolean;
  onEpisodeChange?: (season: number | undefined, episode: number) => void;
  onEnded?: () => void;
}

export function VidRiftPlayer({
  mediaType,
  id,
  malId,
  title,
  backdropUrl,
  season = 1,
  episode = 1,
  isAnimeMovie = false,
  dub = false,
  downloadInPlayer = false,
  serverId = "vidrift",
  popupShield = true,
  theaterMode = false,
  onEpisodeChange,
  onEnded,
}: VidRiftPlayerProps) {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const iframeRef = React.useRef<HTMLIFrameElement>(null);
  const resumeSentForKeyRef = React.useRef<string | null>(null);
  const lastRemoteSyncRef = React.useRef<number>(0);
  const lastSyncedTimeRef = React.useRef<number>(-1);

  const [ambientGlow, setAmbientGlow] = React.useState(true);
  const [defaultSub, setDefaultSub] = React.useState(
    process.env.NEXT_PUBLIC_DEFAULT_SUB || "id"
  );
  const [savedStartAt, setSavedStartAt] = React.useState(0);
  const [playerError, setPlayerError] = React.useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = React.useState(0);

  // Track initial target so vidrift:episode updates URL without remounting iframe
  const [activeTarget] = React.useState({
    mediaType,
    id,
    season,
    episode,
    isAnimeMovie,
  });

  // Update activeTarget only when props navigate explicitly from outside (e.g. clicking episode list)
  const targetSignature = `${mediaType}:${id}:${season}:${episode}:${dub}:${downloadInPlayer}:${serverId}:${reloadNonce}`;
  const mediaKey = `${mediaType}:${id}`;
  const sandboxValue =
    serverId !== "vidrift" && popupShield
      ? "allow-scripts allow-same-origin allow-forms allow-presentation"
      : undefined;

  React.useEffect(() => {
    const syncSettings = () => {
      const s = getUserSettings();
      setAmbientGlow(s.ambientGlow);
      setDefaultSub(s.defaultSub);
    };
    syncSettings();
    window.addEventListener(STORAGE_SYNC_EVENT, syncSettings);
    return () => window.removeEventListener(STORAGE_SYNC_EVENT, syncSettings);
  }, []);

  React.useEffect(() => {
    setPlayerError(null);
    lastSyncedTimeRef.current = -1;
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
    const brand = process.env.NEXT_PUBLIC_SITE_NAME || "XarrStreams";
    const brandColor = process.env.NEXT_PUBLIC_BRAND_COLOR || "E11D48";
    const brandLogo = process.env.NEXT_PUBLIC_BRAND_LOGO_URL || undefined;

    if (mediaType === "movie") {
      return buildServerEmbedUrl(
        serverId,
        { mediaType: "movie", id },
        {
          title,
          brand,
          brandColor,
          brandLogo,
          sub: defaultSub,
          fsParent: true,
          download: downloadInPlayer,
          startAt: savedStartAt,
        }
      );
    }

    if (mediaType === "tv") {
      return buildServerEmbedUrl(
        serverId,
        { mediaType: "tv", id, season, episode },
        {
          title,
          brand,
          brandColor,
          brandLogo,
          sub: defaultSub,
          fsParent: true,
          download: downloadInPlayer,
          startAt: savedStartAt,
        }
      );
    }

    return buildServerEmbedUrl(
      serverId,
      { mediaType: "anime", id, episode, isMovie: isAnimeMovie },
      {
        title,
        brand,
        brandColor,
        brandLogo,
        sub: defaultSub,
        fsParent: true,
        dub,
        download: downloadInPlayer,
        startAt: savedStartAt,
        malId,
      }
    );
  }, [
    serverId,
    mediaType,
    id,
    season,
    episode,
    isAnimeMovie,
    title,
    defaultSub,
    dub,
    downloadInPlayer,
    savedStartAt,
    malId,
  ]);

  const syncRemoteProgress = React.useCallback(
    async (
      payload: {
        mediaKey: string;
        mediaId: number;
        mediaType: MediaType;
        title: string;
        backdropPath: string | null;
        season?: number;
        episode?: number;
        currentTime: number;
        duration: number;
      },
      force = false
    ) => {
      if (
        !force &&
        lastSyncedTimeRef.current >= 0 &&
        Math.abs(payload.currentTime - lastSyncedTimeRef.current) < 5
      ) {
        return;
      }
      lastSyncedTimeRef.current = payload.currentTime;
      try {
        await fetch("/api/progress", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      } catch {
        // Silent fallback: localStorage remains source of truth for guests
      }
    },
    []
  );

  React.useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (VIDY_ORIGINS.has(event.origin)) {
        const raw =
          typeof event.data === "string"
            ? (() => {
                try {
                  return JSON.parse(event.data) as Record<string, unknown>;
                } catch {
                  return null;
                }
              })()
            : (event.data as Record<string, unknown> | null);
        if (!raw || typeof raw !== "object") return;

        const ev =
          raw.type === "PLAYER_EVENT" && raw.data && typeof raw.data === "object"
            ? (raw.data as {
                event?: string;
                currentTime?: number;
                duration?: number;
              })
            : typeof raw.event === "string"
              ? (raw as {
                  event?: string;
                  currentTime?: number;
                  duration?: number;
                })
              : null;

        if (ev) {
          const ct = Number(ev.currentTime || 0);
          const dur = Number(ev.duration || 0);
          if (ct > 0 || dur > 0) {
            saveContinueWatchingItem({
              key: mediaKey,
              id,
              malId: malId ?? undefined,
              mediaType,
              title,
              backdropPath: backdropUrl,
              season: mediaType === "tv" ? season : undefined,
              episode: mediaType !== "movie" ? episode : undefined,
              currentTime: ct,
              duration: dur,
              updatedAt: Date.now(),
            });
          }
          if (ev.event === "ended") {
            if (mediaType !== "movie") {
              const watchedKey =
                mediaType === "tv" ? `tv:${id}:s${season}` : mediaKey;
              markEpisodeWatched(watchedKey, episode);
            }
            onEnded?.();
          }
          const now = Date.now();
          if (
            (ev.event === "pause" ||
              ev.event === "ended" ||
              now - lastRemoteSyncRef.current >= 60_000) &&
            (ct > 0 || dur > 0)
          ) {
            lastRemoteSyncRef.current = now;
            void syncRemoteProgress(
              {
                mediaKey,
                mediaId: id,
                mediaType,
                title,
                backdropPath: backdropUrl,
                season: mediaType === "tv" ? season : undefined,
                episode: mediaType !== "movie" ? episode : undefined,
                currentTime: ct,
                duration: dur,
              },
              ev.event === "ended"
            );
          }
          return;
        }

        if (raw.type === "MEDIA_DATA" && raw.data && typeof raw.data === "object") {
          const entries = Object.values(
            raw.data as Record<
              string,
              {
                progress?: { watched?: number; duration?: number };
                last_season_watched?: string | number;
                last_episode_watched?: string | number;
              }
            >
          );
          const latest = entries[0];
          const watched = Number(latest?.progress?.watched || 0);
          const dur = Number(latest?.progress?.duration || 0);
          if (watched > 0 || dur > 0) {
            const sn = Number(latest?.last_season_watched || season);
            const ep = Number(latest?.last_episode_watched || episode);
            saveContinueWatchingItem({
              key: mediaKey,
              id,
              malId: malId ?? undefined,
              mediaType,
              title,
              backdropPath: backdropUrl,
              season: mediaType === "tv" ? sn : undefined,
              episode: mediaType !== "movie" ? ep : undefined,
              currentTime: watched,
              duration: dur,
              updatedAt: Date.now(),
            });
            const now = Date.now();
            if (now - lastRemoteSyncRef.current >= 60_000) {
              lastRemoteSyncRef.current = now;
              void syncRemoteProgress({
                mediaKey,
                mediaId: id,
                mediaType,
                title,
                backdropPath: backdropUrl,
                season: mediaType === "tv" ? sn : undefined,
                episode: mediaType !== "movie" ? ep : undefined,
                currentTime: watched,
                duration: dur,
              });
            }
          }
        }
        return;
      }

      if (event.origin !== VIDRIFT_ORIGIN) return;
      const data = event.data as VidRiftMessage | null;
      if (!data || typeof data !== "object" || !("type" in data)) return;

      switch (data.type) {
        case "vidrift:progress": {
          const ep = data.anilist?.episode ?? data.episode ?? episode;
          const sn = data.season ?? season;
          const resolvedId = data.anilist?.id ?? data.tmdbId ?? id;
          const resolvedKey =
            mediaType === "anime" && data.anilist?.id
              ? `anime:${data.anilist.id}`
              : mediaKey;

          saveContinueWatchingItem({
            key: resolvedKey,
            id: resolvedId,
            malId: data.anilist?.mal ?? malId ?? undefined,
            mediaType,
            title,
            backdropPath: backdropUrl,
            season: mediaType === "tv" ? sn : undefined,
            episode: mediaType !== "movie" ? ep : undefined,
            currentTime: data.currentTime || 0,
            duration: data.duration || 0,
            updatedAt: Date.now(),
          });

          const now = Date.now();
          if (now - lastRemoteSyncRef.current >= 60_000) {
            lastRemoteSyncRef.current = now;
            void syncRemoteProgress({
              mediaKey: resolvedKey,
              mediaId: resolvedId,
              mediaType,
              title,
              backdropPath: backdropUrl,
              season: mediaType === "tv" ? sn : undefined,
              episode: mediaType !== "movie" ? ep : undefined,
              currentTime: data.currentTime || 0,
              duration: data.duration || 0,
            });
          }
          break;
        }

        case "vidrift:paused": {
          const saved = getProgressForKey(mediaKey);
          if (saved) {
            lastRemoteSyncRef.current = Date.now();
            void syncRemoteProgress({
              mediaKey: saved.key,
              mediaId: saved.id,
              mediaType: saved.mediaType,
              title: saved.title,
              backdropPath: saved.backdropPath,
              season: saved.season,
              episode: saved.episode,
              currentTime: data.currentTime ?? saved.currentTime,
              duration: data.duration ?? saved.duration,
            });
          }
          break;
        }

        case "vidrift:episode": {
          if (mediaType === "tv" && data.tmdbId && data.season && data.episode) {
            window.history.replaceState(
              null,
              "",
              `/watch/tv/${data.tmdbId}/${data.season}/${data.episode}`
            );
            onEpisodeChange?.(data.season, data.episode);
          } else if (mediaType === "anime" && data.anilist?.episode) {
            const targetId = data.anilist.id || id;
            window.history.replaceState(
              null,
              "",
              `/watch/anime/${targetId}/${data.anilist.episode}`
            );
            onEpisodeChange?.(undefined, data.anilist.episode);
          }
          break;
        }

        case "vidrift:ended": {
          const ep = data.anilist?.episode ?? data.episode ?? episode;
          const sn = data.season ?? season;
          if (mediaType !== "movie") {
            const watchedKey =
              mediaType === "tv" ? `tv:${id}:s${sn}` : mediaKey;
            markEpisodeWatched(watchedKey, ep);
          }
          onEnded?.();
          const saved = getProgressForKey(mediaKey);
          if (saved) {
            lastRemoteSyncRef.current = Date.now();
            void syncRemoteProgress(
              {
                mediaKey: saved.key,
                mediaId: saved.id,
                mediaType: saved.mediaType,
                title: saved.title,
                backdropPath: saved.backdropPath,
                season: saved.season,
                episode: ep,
                currentTime: saved.duration || saved.currentTime,
                duration: saved.duration,
              },
              true
            );
          }
          break;
        }

        case "vidrift:wont-play": {
          const reason =
            data.reason || "Video source is currently unavailable for this title.";
          setPlayerError(reason);
          toast.error(reason);
          break;
        }

        case "vidrift:fullscreen": {
          if (data.on) {
            void containerRef.current?.requestFullscreen?.().catch(() => {});
          } else if (document.fullscreenElement) {
            void document.exitFullscreen?.().catch(() => {});
          }
          break;
        }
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
    season,
    syncRemoteProgress,
    title,
  ]);

  const handleIframeLoad = () => {
    if (serverId !== "vidrift") return;
    const resumeKey = `${activeTarget.mediaType}:${activeTarget.id}:${season}:${episode}`;
    if (resumeSentForKeyRef.current === resumeKey) return;
    resumeSentForKeyRef.current = resumeKey;

    const saved = getProgressForKey(mediaKey);
    if (
      saved &&
      saved.currentTime > 5 &&
      (mediaType === "movie" ||
        (saved.episode === episode &&
          (mediaType !== "tv" || saved.season === season)))
    ) {
      iframeRef.current?.contentWindow?.postMessage(
        { type: "vidrift:resume", currentTime: saved.currentTime },
        VIDRIFT_ORIGIN
      );
    }
  };

  return (
    <div
      className={`relative mx-auto w-full transition-all duration-300 ${
        theaterMode ? "max-w-7xl" : "max-w-6xl"
      }`}
    >
      {/* Dynamic Ambient Cinema Glow (toggled via Settings) */}
      {ambientGlow && backdropUrl && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-8 -z-10 opacity-20 blur-[110px]"
          style={{
            backgroundImage: `url(${backdropUrl})`,
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
        />
      )}

      <div
        ref={containerRef}
        className="relative aspect-video w-full overflow-hidden rounded-xl bg-black ring-1 ring-white/10 shadow-2xl"
      >
        {/* VidRift NEVER receives sandbox per AGENTS.md; alternative servers use Popup Shield sandbox when enabled */}
        <iframe
          key={`${reloadNonce}:${serverId}:${Boolean(sandboxValue)}`}
          ref={iframeRef}
          src={embedUrl}
          title={`${title} video player`}
          onLoad={handleIframeLoad}
          sandbox={sandboxValue}
          className="absolute inset-0 h-full w-full border-0"
          allowFullScreen
          allow="autoplay; fullscreen"
          referrerPolicy="strict-origin-when-cross-origin"
        />

        {playerError && (
          <div className="absolute inset-x-4 bottom-4 flex flex-col items-start justify-between gap-3 rounded-xl border border-white/10 bg-[#121215]/95 p-4 backdrop-blur-xl sm:flex-row sm:items-center">
            <div className="flex items-center gap-2.5 text-sm text-[#FAFAFA]">
              <AlertTriangle className="h-4 w-4 shrink-0 text-[#FACC15]" />
              <span>{playerError}</span>
            </div>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => {
                setPlayerError(null);
                setReloadNonce((n) => n + 1);
              }}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
