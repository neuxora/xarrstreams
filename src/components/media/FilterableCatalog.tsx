"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { CatalogGrid } from "@/components/media/CatalogGrid";
import {
  FilterBar,
  type FilterBarValues,
} from "@/components/media/FilterBar";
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
  const [filters, setFilters] = React.useState<FilterBarValues>({
    type: initialMediaType,
    genre: "all",
    year: "all",
    country: "all",
    sort: "popularity.desc",
    rating: "0",
  });
  const [items, setItems] = React.useState<MediaItem[]>(initialItems);
  const [loading, setLoading] = React.useState(false);
  const abortRef = React.useRef<AbortController | null>(null);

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

      if (isDefaultFilters(next)) {
        setLoading(false);
        setItems(initialItems);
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
          setItems(Array.isArray(data.results) ? data.results : []);
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        if (!controller.signal.aborted) {
          setItems([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    },
    [initialItems, isDefaultFilters]
  );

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
    </div>
  );
}
