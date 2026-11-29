import type { Metadata } from "next";
import Link from "next/link";
import { CalendarDays } from "lucide-react";
import { FilterableCatalog } from "@/components/media/FilterableCatalog";
import { NetworkHubsStrip } from "@/components/home/NetworkHubsStrip";
import { getDiscoverMedia, getTmdbGenres } from "@/lib/tmdb";

export const revalidate = 43200;

export const metadata: Metadata = {
  title: "Discover",
  description: "Multi-parameter discovery across movies and TV shows on XarrStreams.",
};

export default async function DiscoverPage() {
  const [movieGenres, tvGenres, items] = await Promise.all([
    getTmdbGenres("movie"),
    getTmdbGenres("tv"),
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
            Discover
          </h1>
          <p className="text-sm text-[#A1A1AA]">
            Combine media format, genre, release year, and rating thresholds.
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

      <NetworkHubsStrip compact />

      <FilterableCatalog
        initialMediaType="movie"
        showTypeToggle
        movieGenres={movieGenres}
        tvGenres={tvGenres}
        initialItems={items}
      />
    </div>
  );
}
