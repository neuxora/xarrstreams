"use client";

import * as React from "react";
import Link from "next/link";
import { BellRing, CheckCircle2, Clock, Loader2, Play } from "lucide-react";
import { useI18n } from "@/components/layout/LanguageProvider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { MyListItem, WatchProgressItem } from "@/types/media";

interface AiringMediaItem {
  id: number;
  title: { english: string | null; romaji: string | null };
  coverImage: { large: string | null } | null;
  status: string | null;
  episodes: number | null;
  nextAiringEpisode: {
    episode: number;
    airingAt: number;
    timeUntilAiring: number;
  } | null;
}

interface TrackedAnimeRow {
  media: AiringMediaItem;
  watchedEp: number;
  availableEp: number;
  nextWatchEp: number;
  behindCount: number;
}

interface PersonalAiringTrackerProps {
  myList: MyListItem[];
  progressList: WatchProgressItem[];
  watchedEpisodes: Record<string, number[]>;
}

const ANILIST_BATCH_QUERY = `
query ($ids: [Int]) {
  Page(page: 1, perPage: 30) {
    media(id_in: $ids, type: ANIME) {
      id
      title {
        english
        romaji
      }
      coverImage {
        large
      }
      status
      episodes
      nextAiringEpisode {
        episode
        airingAt
        timeUntilAiring
      }
    }
  }
}
`;

function formatCountdown(secondsUntil: number, locale: "id" | "en"): string {
  if (secondsUntil <= 0) {
    return locale === "id" ? "Tayang sekarang" : "Airing now";
  }
  const days = Math.floor(secondsUntil / 86400);
  const hours = Math.floor((secondsUntil % 86400) / 3600);
  const mins = Math.floor((secondsUntil % 3600) / 60);

  if (days > 0) {
    return locale === "id" ? `${days}h ${hours}j` : `${days}d ${hours}h`;
  }
  if (hours > 0) {
    return locale === "id" ? `${hours}j ${mins}m` : `${hours}h ${mins}m`;
  }
  return `${Math.max(1, mins)}m`;
}

export function PersonalAiringTracker({
  myList,
  progressList,
  watchedEpisodes,
}: PersonalAiringTrackerProps) {
  const { locale, t } = useI18n();
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState(false);
  const [mediaList, setMediaList] = React.useState<AiringMediaItem[]>([]);
  const [nowSec, setNowSec] = React.useState<number>(() =>
    Math.floor(Date.now() / 1000)
  );

  const animeIds = React.useMemo(() => {
    const idSet = new Set<number>();
    for (const item of myList) {
      if (item.mediaType === "anime" && item.id > 0) idSet.add(item.id);
    }
    for (const prog of progressList) {
      if (prog.mediaType === "anime" && prog.id > 0) idSet.add(prog.id);
    }
    return Array.from(idSet).slice(0, 30);
  }, [myList, progressList]);

  const idsKey = animeIds.join(",");

  React.useEffect(() => {
    const timer = window.setInterval(() => {
      setNowSec(Math.floor(Date.now() / 1000));
    }, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  React.useEffect(() => {
    if (animeIds.length === 0) {
      setMediaList([]);
      setLoading(false);
      setError(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(false);

    fetch("https://graphql.anilist.co", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        query: ANILIST_BATCH_QUERY,
        variables: { ids: animeIds },
      }),
    })
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return (await res.json()) as {
          data?: { Page?: { media?: AiringMediaItem[] } };
        };
      })
      .then((json) => {
        if (cancelled) return;
        const list = json.data?.Page?.media || [];
        setMediaList(list);
      })
      .catch(() => {
        if (!cancelled) setError(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [idsKey, animeIds]);

  const rows: TrackedAnimeRow[] = React.useMemo(() => {
    const progressByAnimeId = new Map<number, number>();
    for (const p of progressList) {
      if (p.mediaType === "anime" && p.episode) {
        const prev = progressByAnimeId.get(p.id) || 0;
        if (p.episode > prev) progressByAnimeId.set(p.id, p.episode);
      }
    }

    const mapped = mediaList.map((media) => {
      const key = `anime:${media.id}`;
      const marked = watchedEpisodes[key] || [];
      const maxMarked = marked.length > 0 ? Math.max(...marked) : 0;
      const progEp = progressByAnimeId.get(media.id) || 0;
      const watchedEp = Math.max(maxMarked, progEp);
      const availableEp = media.nextAiringEpisode
        ? Math.max(0, media.nextAiringEpisode.episode - 1)
        : media.episodes ?? 0;
      const behindCount = Math.max(0, availableEp - watchedEp);
      const nextWatchEp =
        availableEp > 0 ? Math.min(availableEp, watchedEp + 1) : 1;

      return {
        media,
        watchedEp,
        availableEp,
        nextWatchEp: Math.max(1, nextWatchEp),
        behindCount,
      };
    });

    return mapped.sort((a, b) => {
      const aAiring = a.media.nextAiringEpisode?.airingAt ?? Number.MAX_SAFE_INTEGER;
      const bAiring = b.media.nextAiringEpisode?.airingAt ?? Number.MAX_SAFE_INTEGER;
      if (aAiring !== bAiring) return aAiring - bAiring;
      return b.behindCount - a.behindCount;
    });
  }, [mediaList, progressList, watchedEpisodes]);

  if (animeIds.length === 0) {
    return (
      <div className="rounded-2xl border border-white/[0.08] bg-[#121215] p-10 text-center">
        <BellRing
          className="mx-auto mb-3 h-7 w-7 text-[#E11D48]"
          aria-hidden="true"
        />
        <p className="font-display text-lg font-semibold text-[#FAFAFA]">
          {t.airingTracker.emptyTitle}
        </p>
        <p className="mx-auto mt-1 max-w-md text-sm text-[#A1A1AA]">
          {t.airingTracker.emptyDesc}
        </p>
        <div className="mt-5">
          <Button asChild variant="secondary">
            <Link href="/anime" prefetch={false}>
              {t.airingTracker.browseAnime}
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="space-y-3" aria-busy="true" aria-label={t.airingTracker.loading}>
        <div className="flex items-center gap-2 text-xs text-[#A1A1AA]">
          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          <span>{t.airingTracker.loading}</span>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: Math.min(6, animeIds.length) }, (_, idx) => (
            <Skeleton key={idx} className="h-32 w-full rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  if (error && rows.length === 0) {
    return (
      <div className="rounded-2xl border border-white/[0.08] bg-[#121215] p-8 text-center text-sm text-[#A1A1AA]">
        {t.airingTracker.error}
      </div>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {rows.map(({ media, watchedEp, availableEp, nextWatchEp, behindCount }) => {
        const displayTitle =
          media.title.english || media.title.romaji || `Anime #${media.id}`;
        const cover = media.coverImage?.large || null;
        const nextAiring = media.nextAiringEpisode;
        const countdownSec = nextAiring ? nextAiring.airingAt - nowSec : 0;

        return (
          <div
            key={media.id}
            className="flex gap-3.5 rounded-2xl border border-white/[0.08] bg-[#121215] p-3.5 transition-colors hover:border-white/[0.16]"
          >
            {cover ? (
              <img
                src={cover}
                alt={displayTitle}
                className="h-28 w-20 shrink-0 rounded-xl object-cover bg-[#1E1E24]"
                loading="lazy"
              />
            ) : (
              <div className="h-28 w-20 shrink-0 rounded-xl bg-[#1E1E24]" />
            )}

            <div className="flex min-w-0 flex-1 flex-col justify-between gap-2">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  {nextAiring ? (
                    <Badge variant="live" className="text-[10px]">
                      <Clock className="mr-1 h-3 w-3" aria-hidden="true" />
                      {t.airingTracker.nextEpIn} {nextAiring.episode}:{" "}
                      {formatCountdown(countdownSec, locale)}
                    </Badge>
                  ) : (
                    <Badge variant="muted" className="text-[10px]">
                      {media.status === "RELEASING"
                        ? t.airingTracker.airingNow
                        : t.airingTracker.completedOrUpcoming}
                    </Badge>
                  )}
                </div>

                <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-[#FAFAFA]">
                  {displayTitle}
                </h3>

                <p className="text-xs text-[#A1A1AA] tabular-nums">
                  {behindCount > 0 ? (
                    <span className="text-[#FACC15]">
                      {behindCount} {t.airingTracker.episodesBehind} ({watchedEp}/
                      {availableEp})
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[#34D399]">
                      <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                      {t.airingTracker.caughtUp}
                      {availableEp > 0 ? ` (${watchedEp}/${availableEp})` : ""}
                    </span>
                  )}
                </p>
              </div>

              <div>
                <Button asChild size="sm" variant="secondary" className="h-8 text-xs">
                  <Link
                    href={`/watch/anime/${media.id}/${nextWatchEp}`}
                    prefetch={false}
                  >
                    <Play className="h-3 w-3 fill-current" aria-hidden="true" />
                    {t.airingTracker.watchEp} {nextWatchEp}
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
