"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { Loader2 } from "lucide-react";
import { CatalogGrid } from "@/components/media/CatalogGrid";
import {
  FilterBar,
  type FilterBarValues,
} from "@/components/media/FilterBar";
import { useI18n } from "@/components/layout/LanguageProvider";
import { Button } from "@/components/ui/button";
import type { MediaItem } from "@/types/media";

interface FilterableCatalogProps {
  initialMediaType: "movie" | "tv";
  showTypeToggle?: boolean;
  movieGenres: { id: number; name: string }[];
  tvGenres?: { id: number; name: string }[];
  initialItems: MediaItem[];
}

const VALID_SORTS = new Set([
  "popularity.desc",
  "vote_average.desc",
  "primary_release_date.desc",
  "first_air_date.desc",
]);

function normalizeSortForType(
  sort: string,
  mediaType: "movie" | "tv"
): string {
  if (!VALID_SORTS.has(sort)) return "popularity.desc";
  if (mediaType === "movie" && sort === "first_air_date.desc") {
    return "primary_release_date.desc";
  }
  if (mediaType === "tv" && sort === "primary_release_date.desc") {
    return "first_air_date.desc";
  }
  return sort;
}

export function FilterableCatalog({
  initialMediaType,
  showTypeToggle = false,
  movieGenres,
  tvGenres,
  initialItems,
}: FilterableCatalogProps) {
  const pathname = usePathname();
  const { locale } = useI18n();
  const [filters, setFilters] = React.useState<FilterBarValues>({
    type: initialMediaType,
    genre: "all",
    year: "all",
    country: "all",
    sort: "popularity.desc",
    rating: "0",
  });
  const [items, setItems] = React.useState<MediaItem[]>(initialItems);
  const [page, setPage] = React.useState(1);
  const [hasMore, setHasMore] = React.useState(initialItems.length > 0);
  const [loading, setLoading] = React.useState(false);
  const [loadingMore, setLoadingMore] = React.useState(false);
  const abortRef = React.useRef<AbortController | null>(null);
  const sentinelRef = React.useRef<HTMLDivElement | null>(null);

  const isDefaultFilters = React.useCallback(
    (next: FilterBarValues) =>
      next.type === initialMediaType &&
      next.genre === "all" &&
      next.year === "all" &&
      next.country === "all" &&
      next.sort === "popularity.desc" &&
      next.rating === "0",
    [initialMediaType]
  );

  const fetchFilteredItems = React.useCallback(
    async (next: FilterBarValues) => {
      abortRef.current?.abort();
      setPage(1);
      setLoadingMore(false);

      if (isDefaultFilters(next)) {
        setLoading(false);
        setItems(initialItems);
        setHasMore(initialItems.length > 0);
        return;
      }

      const controller = new AbortController();
      abortRef.current = controller;
      setLoading(true);

      try {
        const params = new URLSearchParams({
          mediaType: next.type,
          sortBy: next.sort,
          page: "1",
        });
        if (next.genre !== "all") params.set("genre", next.genre);
        if (next.year !== "all") params.set("year", next.year);
        if (next.country !== "all") params.set("country", next.country);
        if (next.rating !== "0") params.set("minRating", next.rating);

        const res = await fetch(`/api/discover?${params.toString()}`, {
          signal: controller.signal,
        });
        if (!res.ok) {
          throw new Error("Failed to load filtered catalog");
        }
        const data = (await res.json()) as { results?: MediaItem[] };
        if (!controller.signal.aborted) {
          const nextResults = Array.isArray(data.results) ? data.results : [];
          setItems(nextResults);
          setHasMore(nextResults.length > 0);
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        if (!controller.signal.aborted) {
          setItems([]);
          setHasMore(false);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    },
    [initialItems, isDefaultFilters]
  );

  const loadNextPage = React.useCallback(async () => {
    if (loading || loadingMore || !hasMore || page >= 20) return;

    const nextPage = page + 1;
    const controller = new AbortController();
    abortRef.current = controller;
    setLoadingMore(true);

    try {
      const params = new URLSearchParams({
        mediaType: filters.type,
        sortBy: filters.sort,
        page: String(nextPage),
      });
      if (filters.genre !== "all") params.set("genre", filters.genre);
      if (filters.year !== "all") params.set("year", filters.year);
      if (filters.country !== "all") params.set("country", filters.country);
      if (filters.rating !== "0") params.set("minRating", filters.rating);

      const res = await fetch(`/api/discover?${params.toString()}`, {
        signal: controller.signal,
      });
      if (!res.ok) {
        throw new Error("Failed to load next catalog page");
      }
      const data = (await res.json()) as { results?: MediaItem[] };
      if (!controller.signal.aborted) {
        const incoming = Array.isArray(data.results) ? data.results : [];
        if (incoming.length === 0) {
          setHasMore(false);
        } else {
          setItems((prev) => {
            const seen = new Set(prev.map((i) => i.key));
            const unique = incoming.filter((i) => !seen.has(i.key));
            return [...prev, ...unique];
          });
          setPage(nextPage);
          setHasMore(nextPage < 20);
        }
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      if (!controller.signal.aborted) {
        setHasMore(false);
      }
    } finally {
      if (!controller.signal.aborted) {
        setLoadingMore(false);
      }
    }
  }, [filters, hasMore, loading, loadingMore, page]);

  React.useEffect(() => {
    const node = sentinelRef.current;
    if (!node || loading || !hasMore) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          void loadNextPage();
        }
      },
      { rootMargin: "320px 0px" }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasMore, loadNextPage, loading]);

  React.useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    const urlType: "movie" | "tv" =
      showTypeToggle && sp.get("type") === "tv" ? "tv" : initialMediaType;
    const parsed: FilterBarValues = {
      type: urlType,
      genre: sp.get("genre") || "all",
      year: sp.get("year") || "all",
      country: sp.get("country") || "all",
      sort: normalizeSortForType(sp.get("sort") || "popularity.desc", urlType),
      rating: sp.get("rating") || "0",
    };

    if (!isDefaultFilters(parsed)) {
      setFilters(parsed);
      void fetchFilteredItems(parsed);
    }

    return () => {
      abortRef.current?.abort();
    };
  }, [fetchFilteredItems, initialMediaType, isDefaultFilters, showTypeToggle]);

  const handleFilterChange = (rawNext: FilterBarValues) => {
    const next: FilterBarValues = {
      ...rawNext,
      sort: normalizeSortForType(rawNext.sort, rawNext.type),
    };
    setFilters(next);

    const params = new URLSearchParams();
    if (showTypeToggle) params.set("type", next.type);
    if (next.genre && next.genre !== "all") params.set("genre", next.genre);
    if (next.year && next.year !== "all") params.set("year", next.year);
    if (next.country && next.country !== "all") {
      params.set("country", next.country);
    }
    if (next.sort && next.sort !== "popularity.desc") {
      params.set("sort", next.sort);
    }
    if (next.rating && next.rating !== "0") params.set("rating", next.rating);

    const qs = params.toString();
    window.history.replaceState(null, "", qs ? `${pathname}?${qs}` : pathname);

    void fetchFilteredItems(next);
  };

  const activeGenres =
    filters.type === "tv" && tvGenres ? tvGenres : movieGenres;

  return (
    <div className="space-y-6">
      <FilterBar
        mediaType={filters.type}
        showTypeToggle={showTypeToggle}
        genres={activeGenres}
        selectedGenre={filters.genre}
        selectedYear={filters.year}
        selectedCountry={filters.country}
        selectedSort={filters.sort}
        selectedMinRating={filters.rating}
        onFilterChange={handleFilterChange}
      />

      <CatalogGrid items={items} loading={loading} />

      {!loading && items.length > 0 && (
        <div
          ref={sentinelRef}
          className="flex flex-col items-center justify-center gap-3 pt-4"
        >
          <p className="text-xs text-[#A1A1AA] tabular-nums">
            {locale === "id"
              ? `Menampilkan ${items.length} judul`
              : `Showing ${items.length} titles`}
          </p>

          {hasMore && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={loadingMore}
              onClick={() => void loadNextPage()}
            >
              {loadingMore && (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              )}
              {loadingMore
                ? locale === "id"
                  ? "Memuat halaman berikutnya..."
                  : "Loading more..."
                : locale === "id"
                  ? "Muat Lebih Banyak"
                  : "Load More"}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
