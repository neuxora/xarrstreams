"use client";

import * as React from "react";
import Link from "next/link";
import {
  Bell,
  Calendar,
  Check,
  Clapperboard,
  Film,
  Play,
  Star,
} from "lucide-react";
import { toast } from "sonner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { TrailerModal } from "@/components/media/TrailerModal";
import {
  getMyList,
  STORAGE_SYNC_EVENT,
  toggleMyListItem,
} from "@/lib/storage";
import { buildWatchHref } from "@/lib/urls";
import { cn } from "@/lib/utils";
import type { UpcomingMediaItem } from "@/types/media";

function formatReleaseBadge(releaseDate: string, todayMs: number | null): string {
  if (!releaseDate) return "TBA";
  if (todayMs === null) return releaseDate;

  const targetMs = new Date(`${releaseDate}T00:00:00`).getTime();
  if (!Number.isFinite(targetMs)) return releaseDate;

  const diffDays = Math.ceil((targetMs - todayMs) / 86_400_000);
  if (diffDays === 0) return "Releases Today";
  if (diffDays === 1) return "Tomorrow";
  if (diffDays > 1 && diffDays <= 60) return `In ${diffDays} days`;
  if (diffDays < 0 && diffDays >= -14) return "Now Playing";
  return releaseDate;
}

interface UpcomingCalendarClientProps {
  movies: UpcomingMediaItem[];
  tvShows: UpcomingMediaItem[];
}

export function UpcomingCalendarClient({
  movies,
  tvShows,
}: UpcomingCalendarClientProps) {
  const [todayMs, setTodayMs] = React.useState<number | null>(null);
  const [myListKeys, setMyListKeys] = React.useState<Set<string>>(new Set());
  const [trailerItem, setTrailerItem] = React.useState<UpcomingMediaItem | null>(
    null
  );

  React.useEffect(() => {
    const now = new Date();
    setTodayMs(
      new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
    );

    const syncList = () => {
      setMyListKeys(new Set(getMyList().map((item) => item.key)));
    };
    syncList();
    window.addEventListener(STORAGE_SYNC_EVENT, syncList);
    return () => window.removeEventListener(STORAGE_SYNC_EVENT, syncList);
  }, []);

  const handleToggleReminder = (item: UpcomingMediaItem) => {
    const res = toggleMyListItem({
      key: item.key,
      id: item.id,
      mediaType: item.mediaType,
      title: item.title,
      posterPath: item.posterUrl,
      rating: item.rating,
      year: item.releaseDate.slice(0, 4),
      genres: item.genres,
    });
    toast.success(
      res.added
        ? `Added "${item.title}" to My List reminders`
        : `Removed "${item.title}" from My List`
    );
  };

  const renderList = (items: UpcomingMediaItem[], emptyText: string) => {
    if (items.length === 0) {
      return (
        <div className="rounded-2xl border border-white/[0.08] bg-[#121215] p-10 text-center text-sm text-[#A1A1AA]">
          {emptyText}
        </div>
      );
    }

    return (
      <div className="grid gap-4 md:grid-cols-2">
        {items.map((item) => {
          const inList = myListKeys.has(item.key);
          const countdownLabel = formatReleaseBadge(item.releaseDate, todayMs);

          return (
            <article
              key={item.key}
              className="flex flex-col gap-4 rounded-2xl border border-white/[0.08] bg-[#121215] p-4 sm:flex-row"
            >
              <Link
                href={buildWatchHref({ mediaType: item.mediaType, id: item.id })}
                prefetch={false}
                aria-label={item.title}
                className="relative aspect-[2/3] w-28 shrink-0 overflow-hidden rounded-xl border border-white/[0.06] bg-[#1E1E24] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF]"
              >
                {item.posterUrl ? (
                  <img
                    src={item.posterUrl}
                    alt={item.title}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center">
                    <Film className="h-6 w-6 text-[#A1A1AA]" />
                  </div>
                )}
              </Link>

              <div className="flex min-w-0 flex-1 flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E11D48]/30 bg-[#E11D48]/15 px-2.5 py-0.5 font-medium text-[#FDA4AF]">
                      <Calendar className="h-3 w-3" aria-hidden="true" />
                      {countdownLabel}
                    </span>
                    {item.rating > 0 && (
                      <span className="inline-flex items-center gap-1 text-[#FACC15]">
                        <Star className="h-3 w-3 fill-[#FACC15]" />
                        {item.rating}
                      </span>
                    )}
                  </div>

                  <h2 className="line-clamp-1 font-display text-lg font-semibold text-[#FAFAFA]">
                    {item.title}
                  </h2>

                  {item.releaseDate && (
                    <p className="text-xs text-[#A1A1AA] tabular-nums">
                      Release Date: {item.releaseDate}
                      {item.genres.length > 0
                        ? ` · ${item.genres.slice(0, 2).join(", ")}`
                        : ""}
                    </p>
                  )}

                  {item.overview && (
                    <p className="line-clamp-2 text-xs leading-relaxed text-[#D4D4D8]">
                      {item.overview}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant={inList ? "secondary" : "default"}
                    onClick={() => handleToggleReminder(item)}
                    className={cn(
                      "h-9",
                      inList && "border-emerald-500/35 text-emerald-300"
                    )}
                  >
                    {inList ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : (
                      <Bell className="h-3.5 w-3.5" />
                    )}
                    {inList ? "In My List" : "Remind Me"}
                  </Button>

                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() => setTrailerItem(item)}
                    className="h-9"
                  >
                    <Clapperboard className="h-3.5 w-3.5" />
                    Trailer
                  </Button>

                  <Button asChild size="sm" variant="outline" className="h-9">
                    <Link
                      href={buildWatchHref({
                        mediaType: item.mediaType,
                        id: item.id,
                      })}
                      prefetch={false}
                    >
                      <Play className="h-3.5 w-3.5" />
                      Open Page
                    </Link>
                  </Button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    );
  };

  return (
    <>
      <Tabs defaultValue="movies">
        <TabsList>
          <TabsTrigger value="movies">
            Upcoming Movies ({movies.length})
          </TabsTrigger>
          <TabsTrigger value="tv">
            On The Air &amp; Returning ({tvShows.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="movies">
          {renderList(
            movies,
            "No upcoming movie releases available right now."
          )}
        </TabsContent>

        <TabsContent value="tv">
          {renderList(
            tvShows,
            "No upcoming or on-the-air series available right now."
          )}
        </TabsContent>
      </Tabs>

      {trailerItem && (
        <TrailerModal
          open={Boolean(trailerItem)}
          onOpenChange={(open) => {
            if (!open) setTrailerItem(null);
          }}
          mediaType={trailerItem.mediaType}
          id={trailerItem.id}
          title={trailerItem.title}
        />
      )}
    </>
  );
}
