import type { Metadata } from "next";
import Link from "next/link";
import { CalendarDays } from "lucide-react";
import { CatalogGrid } from "@/components/media/CatalogGrid";
import { FilterBar } from "@/components/media/FilterBar";
import { getDiscoverMedia, getTmdbGenres } from "@/lib/tmdb";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "TV Shows Catalog",
  description: "Explore trending series, dramas, sci-fi, and new seasons on XarrStreams.",
};

interface Props {
  searchParams: Promise<{
    genre?: string;
    year?: string;
    sort?: string;
    rating?: string;
    page?: string;
  }>;
}

export default async function TvPage({ searchParams }: Props) {
  const sp = await searchParams;
  const genre = sp.genre || "all";
  const year = sp.year || "all";
  const sort = sp.sort || "popularity.desc";
  const minRating = Number(sp.rating || "0");
  const page = Math.max(1, Number(sp.page || "1"));

  const [genres, items] = await Promise.all([
    getTmdbGenres("tv"),
    getDiscoverMedia({
      mediaType: "tv",
      genre,
      year,
      minRating,
      sortBy: sort,
      page,
    }),
  ]);

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 pb-24 pt-24 sm:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#FAFAFA]">
            TV Shows
          </h1>
          <p className="text-sm text-[#A1A1AA]">
            Browse ongoing seasons, miniseries, and binge-worthy dramas.
          </p>
        </div>

        <Link
          href="/upcoming"
          className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-white/10 bg-[#121215] px-4 text-xs font-medium text-[#FAFAFA] transition-colors hover:bg-white/10"
        >
          <CalendarDays className="h-4 w-4 text-[#E11D48]" aria-hidden="true" />
          Release Calendar
        </Link>
      </div>

      <FilterBar
        mediaType="tv"
        genres={genres}
        selectedGenre={genre}
        selectedYear={year}
        selectedSort={sort}
        selectedMinRating={String(minRating)}
      />

      <CatalogGrid items={items} />
    </div>
  );
}
