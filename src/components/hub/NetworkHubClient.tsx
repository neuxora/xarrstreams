"use client";

import * as React from "react";
import Link from "next/link";
import { ChevronLeft, Loader2 } from "lucide-react";
import { NetworkHubLogo } from "@/components/home/NetworkHubLogo";
import { useI18n } from "@/components/layout/LanguageProvider";
import { CatalogGrid } from "@/components/media/CatalogGrid";
import { InfiniteScrollSentinel } from "@/components/media/InfiniteScrollSentinel";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { NETWORK_HUBS, type NetworkHub } from "@/lib/hubs";
import { cn } from "@/lib/utils";
import type { MediaItem } from "@/types/media";

type HubMediaTab = "movie" | "tv";
type HubSortMode = "popular" | "top_rated" | "newest";

interface CacheEntry {
  items: MediaItem[];
  page: number;
  hasMore: boolean;
}

interface NetworkHubClientProps {
  hub: NetworkHub;
  initialMovies: MediaItem[];
  initialTvShows: MediaItem[];
}

const MOVIE_GENRE_OPTIONS = [
  { id: "28", name: "Action" },
  { id: "12", name: "Adventure" },
  { id: "16", name: "Animation" },
  { id: "35", name: "Comedy" },
  { id: "80", name: "Crime" },
  { id: "99", name: "Documentary" },
  { id: "18", name: "Drama" },
  { id: "10751", name: "Family" },
  { id: "14", name: "Fantasy" },
  { id: "27", name: "Horror" },
  { id: "9648", name: "Mystery" },
  { id: "10749", name: "Romance" },
  { id: "878", name: "Sci-Fi" },
  { id: "53", name: "Thriller" },
];

const TV_GENRE_OPTIONS = [
  { id: "10759", name: "Action & Adventure" },
  { id: "16", name: "Animation" },
  { id: "35", name: "Comedy" },
  { id: "80", name: "Crime" },
  { id: "99", name: "Documentary" },
  { id: "18", name: "Drama" },
  { id: "10751", name: "Family" },
  { id: "10762", name: "Kids" },
  { id: "9648", name: "Mystery" },
  { id: "10765", name: "Sci-Fi & Fantasy" },
];

const MAX_PAGES = 10;

function mergeUniqueMedia(prev: MediaItem[], next: MediaItem[]): MediaItem[] {
  const seen = new Set(prev.map((item) => item.key));
  const merged = [...prev];
  for (const item of next) {
    if (!seen.has(item.key)) {
      seen.add(item.key);
      merged.push(item);
    }
  }
  return merged;
}

function getCacheKey(tab: HubMediaTab, sort: HubSortMode, genre: string) {
  return `${tab}:${sort}:${genre}`;
}

export function NetworkHubClient({
  hub,
  initialMovies,
  initialTvShows,
}: NetworkHubClientProps) {
  const { t } = useI18n();

  const defaultTab: HubMediaTab = hub.supportMovies ? "movie" : "tv";
  const [activeTab, setActiveTab] = React.useState<HubMediaTab>(defaultTab);
  const [sortMode, setSortMode] = React.useState<HubSortMode>("popular");
  const [genre, setGenre] = React.useState<string>("all");

  const cacheRef = React.useRef<Record<string, CacheEntry>>({
    [getCacheKey("movie", "popular", "all")]: {
      items: initialMovies,
      page: 1,
      hasMore: initialMovies.length >= 20,
    },
    [getCacheKey("tv", "popular", "all")]: {
      items: initialTvShows,
      page: 1,
      hasMore: initialTvShows.length >= 20,
    },
  });

  const initialEntry = cacheRef.current[getCacheKey(defaultTab, "popular", "all")];
  const [items, setItems] = React.useState<MediaItem[]>(initialEntry.items);
  const [page, setPage] = React.useState<number>(initialEntry.page);
  const [hasMore, setHasMore] = React.useState<boolean>(initialEntry.hasMore);
  const [loading, setLoading] = React.useState(false);
  const [loadingMore, setLoadingMore] = React.useState(false);

  const requestIdRef = React.useRef(0);

  const fetchHubPage = React.useCallback(
    async (
      targetTab: HubMediaTab,
      targetSort: HubSortMode,
      targetGenre: string,
      targetPage: number
    ): Promise<MediaItem[]> => {
      const sortParam =
        targetSort === "top_rated"
          ? "vote_average.desc"
          : targetSort === "newest"
            ? targetTab === "movie"
              ? "primary_release_date.desc"
              : "first_air_date.desc"
            : "popularity.desc";

      const params = new URLSearchParams({
        mediaType: targetTab,
        sortBy: sortParam,
        page: String(targetPage),
      });

      if (targetGenre !== "all") {
        params.set("genre", targetGenre);
      }
      if (targetTab === "movie") {
        if (hub.watchProvider) params.set("provider", hub.watchProvider);
        if (hub.withCompanies) params.set("withCompanies", hub.withCompanies);
      } else {
        if (hub.withNetworks) {
          params.set("withNetworks", hub.withNetworks);
        } else if (hub.watchProvider) {
          params.set("provider", hub.watchProvider);
        }
        if (hub.withCompanies) params.set("withCompanies", hub.withCompanies);
      }

      const res = await fetch(`/api/discover?${params.toString()}`);
      if (!res.ok) return [];
      const data = (await res.json()) as { results?: MediaItem[] };
      return Array.isArray(data.results) ? data.results : [];
    },
    [hub.watchProvider, hub.withCompanies, hub.withNetworks]
  );

  const loadFiltered = React.useCallback(
    async (
      nextTab: HubMediaTab,
      nextSort: HubSortMode,
      nextGenre: string
    ) => {
      const key = getCacheKey(nextTab, nextSort, nextGenre);
      const cached = cacheRef.current[key];
      if (cached) {
        requestIdRef.current += 1;
        setLoading(false);
        setItems(cached.items);
        setPage(cached.page);
        setHasMore(cached.hasMore);
        return;
      }

      const reqId = ++requestIdRef.current;
      setLoading(true);
      try {
        const nextItems = await fetchHubPage(nextTab, nextSort, nextGenre, 1);
        if (reqId !== requestIdRef.current) return;
        const entry: CacheEntry = {
          items: nextItems,
          page: 1,
          hasMore: nextItems.length >= 20,
        };
        cacheRef.current[key] = entry;
        setItems(entry.items);
        setPage(entry.page);
        setHasMore(entry.hasMore);
      } finally {
        if (reqId === requestIdRef.current) {
          setLoading(false);
        }
      }
    },
    [fetchHubPage]
  );

  const handleTabChange = (nextTab: HubMediaTab) => {
    if (nextTab === activeTab) return;
    setActiveTab(nextTab);
    setGenre("all");
    void loadFiltered(nextTab, sortMode, "all");
  };

  const handleSortChange = (nextSort: string) => {
    const typed = nextSort as HubSortMode;
    setSortMode(typed);
    void loadFiltered(activeTab, typed, genre);
  };

  const handleGenreChange = (nextGenre: string) => {
    setGenre(nextGenre);
    void loadFiltered(activeTab, sortMode, nextGenre);
  };

  const handleLoadMore = async () => {
    if (loadingMore || !hasMore || page >= MAX_PAGES) return;
    const reqId = ++requestIdRef.current;
    const targetTab = activeTab;
    const targetSort = sortMode;
    const targetGenre = genre;
    const nextPage = page + 1;

    setLoadingMore(true);
    try {
      const batch = await fetchHubPage(
        targetTab,
        targetSort,
        targetGenre,
        nextPage
      );
      if (reqId !== requestIdRef.current) return;
      const merged = mergeUniqueMedia(items, batch);
      const nextHasMore = batch.length >= 20 && nextPage < MAX_PAGES;
      cacheRef.current[getCacheKey(targetTab, targetSort, targetGenre)] = {
        items: merged,
        page: nextPage,
        hasMore: nextHasMore,
      };
      setItems(merged);
      setPage(nextPage);
      setHasMore(nextHasMore);
    } finally {
      if (reqId === requestIdRef.current) {
        setLoadingMore(false);
      }
    }
  };

  const genreOptions =
    activeTab === "movie" ? MOVIE_GENRE_OPTIONS : TV_GENRE_OPTIONS;

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 pb-24 pt-24 sm:px-8">
      <div className="space-y-4">
        <Link
          href="/discover"
          prefetch={false}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#A1A1AA] transition-colors hover:text-[#FAFAFA]"
        >
          <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
          {t.hub.backToDiscover}
        </Link>

        <div className="rounded-3xl border border-white/[0.08] bg-[#121215] p-6 sm:p-8">
          <div className="flex flex-wrap items-center gap-4">
            <NetworkHubLogo slug={hub.slug} size="lg" />
            <span className="rounded-full border border-white/10 bg-white/[0.05] px-3 py-0.5 text-xs font-medium text-[#D4D4D8]">
              {hub.badge}
            </span>
          </div>

          <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-[#FAFAFA] sm:text-4xl">
            {hub.name}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#A1A1AA] sm:text-base">
            {hub.tagline}
          </p>
        </div>

        {/* Quick hub switcher across all 12 platforms and studios */}
        <nav
          aria-label="Streaming and studio hubs"
          className="flex gap-2 overflow-x-auto pb-1"
        >
          {NETWORK_HUBS.map((item) => {
            const isActive = item.slug === hub.slug;
            return (
              <Link
                key={item.slug}
                href={`/hub/${item.slug}`}
                prefetch={false}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "inline-flex shrink-0 items-center rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF]",
                  isActive
                    ? "border-transparent bg-[#F7F4EF] text-[#09090B]"
                    : "border-white/10 bg-[#121215] text-[#A1A1AA] hover:border-white/20 hover:text-[#FAFAFA]"
                )}
              >
                {item.name}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Media type tabs + Sort + Genre controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {hub.supportMovies && (
            <button
              type="button"
              onClick={() => handleTabChange("movie")}
              aria-pressed={activeTab === "movie"}
              className={cn(
                "min-h-[38px] cursor-pointer rounded-full px-4 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF]",
                activeTab === "movie"
                  ? "bg-[#F7F4EF] text-[#09090B]"
                  : "border border-white/10 bg-[#121215] text-[#A1A1AA] hover:text-[#FAFAFA]"
              )}
            >
              {t.hub.moviesTab}
            </button>
          )}
          {hub.supportTv && (
            <button
              type="button"
              onClick={() => handleTabChange("tv")}
              aria-pressed={activeTab === "tv"}
              className={cn(
                "min-h-[38px] cursor-pointer rounded-full px-4 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF]",
                activeTab === "tv"
                  ? "bg-[#F7F4EF] text-[#09090B]"
                  : "border border-white/10 bg-[#121215] text-[#A1A1AA] hover:text-[#FAFAFA]"
              )}
            >
              {t.hub.tvTab}
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Select value={genre} onValueChange={handleGenreChange}>
            <SelectTrigger
              aria-label={t.hub.allGenres}
              className="h-9 min-w-[150px] border-white/10 bg-[#121215] text-xs text-[#FAFAFA]"
            >
              <SelectValue placeholder={t.hub.allGenres} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t.hub.allGenres}</SelectItem>
              {genreOptions.map((g) => (
                <SelectItem key={g.id} value={g.id}>
                  {g.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={sortMode} onValueChange={handleSortChange}>
            <SelectTrigger
              aria-label={t.hub.sortPopular}
              className="h-9 min-w-[155px] border-white/10 bg-[#121215] text-xs text-[#FAFAFA]"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="popular">{t.hub.sortPopular}</SelectItem>
              <SelectItem value="top_rated">{t.hub.sortTopRated}</SelectItem>
              <SelectItem value="newest">{t.hub.sortNewest}</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <CatalogGrid items={items} loading={loading} />

      {!loading && hasMore && page < MAX_PAGES && (
        <InfiniteScrollSentinel
          enabled={!loading && hasMore && page < MAX_PAGES}
          loading={loadingMore}
          onLoadMore={handleLoadMore}
          className="flex justify-center pt-2"
        >
          <Button
            type="button"
            variant="secondary"
            onClick={handleLoadMore}
            disabled={loadingMore}
            className="min-w-[180px]"
          >
            {loadingMore && (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            )}
            {loadingMore ? t.hub.loadingMore : t.hub.loadMore}
          </Button>
        </InfiniteScrollSentinel>
      )}
    </div>
  );
}
