"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useI18n } from "@/components/layout/LanguageProvider";

export interface FilterBarValues {
  type: "movie" | "tv";
  genre: string;
  year: string;
  country: string;
  sort: string;
  rating: string;
}

const COUNTRY_OPTIONS = [
  { code: "ID", idLabel: "Indonesia", enLabel: "Indonesia" },
  { code: "KR", idLabel: "Korea Selatan", enLabel: "South Korea" },
  { code: "JP", idLabel: "Jepang", enLabel: "Japan" },
  { code: "US", idLabel: "Amerika Serikat", enLabel: "United States" },
  { code: "GB", idLabel: "Inggris", enLabel: "United Kingdom" },
  { code: "TH", idLabel: "Thailand", enLabel: "Thailand" },
  { code: "FR", idLabel: "Prancis", enLabel: "France" },
  { code: "IN", idLabel: "India", enLabel: "India" },
];

interface FilterBarProps {
  mediaType: "movie" | "tv";
  showTypeToggle?: boolean;
  genres: { id: number; name: string }[];
  selectedGenre: string;
  selectedYear: string;
  selectedCountry?: string;
  selectedSort: string;
  selectedMinRating: string;
  onFilterChange?: (next: FilterBarValues) => void;
}

export function FilterBar({
  mediaType,
  showTypeToggle = false,
  genres,
  selectedGenre,
  selectedYear,
  selectedCountry = "all",
  selectedSort,
  selectedMinRating,
  onFilterChange,
}: FilterBarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { locale, t } = useI18n();

  const updateFilter = (patch: Partial<FilterBarValues>) => {
    const next: FilterBarValues = {
      type: mediaType,
      genre: selectedGenre,
      year: selectedYear,
      country: selectedCountry,
      sort: selectedSort,
      rating: selectedMinRating,
      ...patch,
    };

    if (onFilterChange) {
      onFilterChange(next);
      return;
    }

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
    router.push(qs ? `${pathname}?${qs}` : pathname);
  };

  const currentYear = 2026;
  const years = Array.from({ length: 15 }, (_, i) => String(currentYear - i));

  return (
    <div className="liquid-glass-subtle flex flex-col gap-4 rounded-2xl p-4 sm:p-5">
      {/* Quick-tap Liquid Glass Genre Pills (like Anime Hub) */}
      {genres.length > 0 && (
        <div className="no-scrollbar flex flex-nowrap items-center gap-1.5 overflow-x-auto pb-0.5 pr-6 [mask-image:linear-gradient(to_right,black_88%,transparent_100%)] sm:pr-0 sm:[mask-image:none]">
          <button
            type="button"
            onClick={() => updateFilter({ genre: "all" })}
            aria-pressed={selectedGenre === "all"}
            className={`min-h-[36px] shrink-0 cursor-pointer whitespace-nowrap rounded-full px-3.5 text-xs font-medium transition-all active:scale-[0.96] ${
              selectedGenre === "all"
                ? "bg-[#F7F4EF] text-[#09090B] shadow-sm"
                : "border border-white/[0.12] bg-white/[0.06] text-[#D4D4D8] hover:bg-white/[0.12] hover:text-[#FAFAFA]"
            }`}
          >
            {t.catalog.allGenres}
          </button>
          {genres.slice(0, 12).map((g) => {
            const active = selectedGenre === String(g.id);
            return (
              <button
                key={g.id}
                type="button"
                onClick={() => updateFilter({ genre: String(g.id) })}
                aria-pressed={active}
                className={`min-h-[36px] shrink-0 cursor-pointer whitespace-nowrap rounded-full px-3.5 text-xs font-medium transition-all active:scale-[0.96] ${
                  active
                    ? "bg-[#F7F4EF] text-[#09090B] shadow-sm"
                    : "border border-white/[0.12] bg-white/[0.06] text-[#D4D4D8] hover:bg-white/[0.12] hover:text-[#FAFAFA]"
                }`}
              >
                {g.name}
              </button>
            );
          })}
        </div>
      )}

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      {showTypeToggle && (
        <Tabs
          value={mediaType}
          onValueChange={(val) =>
            updateFilter({
              type: val === "tv" ? "tv" : "movie",
              genre: "all",
            })
          }
        >
          <TabsList>
            <TabsTrigger value="movie">{t.catalog.moviesTab}</TabsTrigger>
            <TabsTrigger value="tv">{t.catalog.tvTab}</TabsTrigger>
          </TabsList>
        </Tabs>
      )}

      <div className="grid flex-1 grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <Select
          value={selectedGenre}
          onValueChange={(val) => updateFilter({ genre: val })}
        >
          <SelectTrigger aria-label="Filter by genre">
            <SelectValue placeholder={t.catalog.allGenres} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t.catalog.allGenres}</SelectItem>
            {genres.map((g) => (
              <SelectItem key={g.id} value={String(g.id)}>
                {g.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={selectedYear}
          onValueChange={(val) => updateFilter({ year: val })}
        >
          <SelectTrigger aria-label="Filter by release year">
            <SelectValue placeholder={t.catalog.allYears} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t.catalog.allYears}</SelectItem>
            {years.map((y) => (
              <SelectItem key={y} value={y}>
                {y}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={selectedCountry}
          onValueChange={(val) => updateFilter({ country: val })}
        >
          <SelectTrigger aria-label="Filter by country">
            <SelectValue
              placeholder={locale === "id" ? "Semua Negara" : "All Countries"}
            />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">
              {locale === "id" ? "Semua Negara" : "All Countries"}
            </SelectItem>
            {COUNTRY_OPTIONS.map((c) => (
              <SelectItem key={c.code} value={c.code}>
                {locale === "id" ? c.idLabel : c.enLabel}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={selectedMinRating}
          onValueChange={(val) => updateFilter({ rating: val })}
        >
          <SelectTrigger aria-label="Filter by minimum rating">
            <SelectValue placeholder={t.catalog.anyRating} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="0">{t.catalog.anyRating}</SelectItem>
            <SelectItem value="6">{t.catalog.rating6}</SelectItem>
            <SelectItem value="7">{t.catalog.rating7}</SelectItem>
            <SelectItem value="8">{t.catalog.rating8}</SelectItem>
          </SelectContent>
        </Select>

        <Select
          value={selectedSort}
          onValueChange={(val) => updateFilter({ sort: val })}
        >
          <SelectTrigger aria-label="Sort results">
            <SelectValue placeholder={t.catalog.mostPopular} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="popularity.desc">
              {t.catalog.mostPopular}
            </SelectItem>
            <SelectItem value="vote_average.desc">
              {t.catalog.highestRated}
            </SelectItem>
            <SelectItem
              value={
                mediaType === "movie"
                  ? "primary_release_date.desc"
                  : "first_air_date.desc"
              }
            >
              {t.catalog.newestReleases}
            </SelectItem>
          </SelectContent>
        </Select>
      </div>
      </div>
    </div>
  );
}
