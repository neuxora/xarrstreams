import type { Metadata } from "next";
import Link from "next/link";
import { CalendarDays } from "lucide-react";
import { FilterableCatalog } from "@/components/media/FilterableCatalog";
import { getDiscoverMedia, getTmdbGenres } from "@/lib/tmdb";

export const revalidate = 43200;

export const metadata: Metadata = {
  title: "Movies Catalog",
  description: "Explore trending, top-rated, and new release movies on XarrStreams.",
};

export default async function MoviesPage() {
  const [genres, items] = await Promise.all([
    getTmdbGenres("movie"),
    getDiscoverMedia({
      mediaType: "movie",
      sortBy: "popularity.desc",
      page: 1,
    }),
  ]);

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 pb-24 pt-24 sm:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#FAFAFA]">
            Movies
          </h1>
          <p className="text-sm text-[#A1A1AA]">
            Filter feature films by genre, release year, and viewer rating.
          </p>
        </div>

        <Link
          href="/upcoming"
          prefetch={false}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-white/10 bg-[#121215] px-4 text-xs font-medium text-[#FAFAFA] transition-colors hover:bg-white/10"
        >
          <CalendarDays className="h-4 w-4 text-[#E11D48]" aria-hidden="true" />
          Release Calendar
        </Link>
      </div>

      <FilterableCatalog
        initialMediaType="movie"
        movieGenres={genres}
        initialItems={items}
      />
    </div>
  );
}
