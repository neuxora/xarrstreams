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
    <div className="flex flex-col gap-4 rounded-2xl border border-white/[0.08] bg-[#121215] p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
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
  );
}
