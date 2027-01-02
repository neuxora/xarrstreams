import type { MediaItem } from "@/types/media";

export interface DiscoverFilters {
  genre: string;
  country: string;
  sort: string;
  year: string;
  rating: string;
}

export const DEFAULT_FILTERS: DiscoverFilters = {
  genre: "all",
  country: "all",
  sort: "popularity.desc",
  year: "all",
  rating: "0",
};
export const FILTER_KEYS = ["genre", "country", "sort", "year", "rating"] as const;
export const MAX_PAGE = 20;

export const COUNTRY_OPTIONS = [
  { code: "ID", idLabel: "Indonesia", enLabel: "Indonesia" },
  { code: "KR", idLabel: "Korea Selatan", enLabel: "South Korea" },
  { code: "JP", idLabel: "Jepang", enLabel: "Japan" },
  { code: "US", idLabel: "Amerika Serikat", enLabel: "United States" },
  { code: "GB", idLabel: "Inggris", enLabel: "United Kingdom" },
  { code: "TH", idLabel: "Thailand", enLabel: "Thailand" },
  { code: "FR", idLabel: "Prancis", enLabel: "France" },
  { code: "IN", idLabel: "India", enLabel: "India" },
];

/** Dipanggil saat render: jam di Worker belum berjalan saat modul dimuat. */
export function getYearOptions(): string[] {
  const currentYear = new Date().getFullYear();
  return Array.from({ length: 15 }, (_, i) => String(currentYear - i));
}

const VALID_SORTS = new Set([
  "popularity.desc",
  "vote_average.desc",
  "primary_release_date.desc",
  "first_air_date.desc",
]);

export function normalizeSortForType(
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

export function uniqueByKey(items: MediaItem[]): MediaItem[] {
  return [...new Map(items.map((item) => [item.key, item])).values()];
}

export function readFilters(sp: URLSearchParams): DiscoverFilters {
  const country = sp.get("country") ?? "all";
  return {
    genre: sp.get("genre") ?? "all",
    country: COUNTRY_OPTIONS.some(({ code }) => code === country) ? country : "all",
    sort: normalizeSortForType(sp.get("sort") ?? "", "movie"),
    year: sp.get("year") ?? "all",
    rating: sp.get("rating") ?? "0",
  };
}

export async function fetchDiscoverPage(
  mediaType: "movie" | "tv",
  filters: DiscoverFilters,
  page: number,
  signal: AbortSignal
): Promise<MediaItem[]> {
  const params = new URLSearchParams({
    mediaType,
    sortBy: normalizeSortForType(filters.sort, mediaType),
    page: String(page),
  });
  if (filters.genre !== "all") params.set("genre", filters.genre);
  if (filters.country !== "all") params.set("country", filters.country);
  if (filters.year !== "all") params.set("year", filters.year);
  // Batas rating juga menuntut minimal 50 penilai. Tanpa itu, urutan rating dan terbaru
  // dipenuhi judul yang dinilai satu orang atau belum rilis.
  const rating =
    filters.rating === "0" && filters.sort !== DEFAULT_FILTERS.sort
      ? "1"
      : filters.rating;
  if (rating !== "0") params.set("minRating", rating);
  const res = await fetch(`/api/discover?${params}`, { signal });
  if (!res.ok) throw new Error("discover failed");
  const data = (await res.json()) as { results?: MediaItem[] };
  return data.results ?? [];
}
