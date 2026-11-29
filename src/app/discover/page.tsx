import type { Metadata } from "next";
import { CatalogGrid } from "@/components/media/CatalogGrid";
import { FilterBar } from "@/components/media/FilterBar";
import { NetworkHubsStrip } from "@/components/home/NetworkHubsStrip";
import { getDiscoverMedia, getTmdbGenres } from "@/lib/tmdb";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Discover",
  description: "Multi-parameter discovery across movies and TV shows on XarrStreams.",
};

interface Props {
  searchParams: Promise<{
    type?: string;
    genre?: string;
    year?: string;
    sort?: string;
    rating?: string;
    page?: string;
  }>;
}

export default async function DiscoverPage({ searchParams }: Props) {
  const sp = await searchParams;
  const mediaType = sp.type === "tv" ? "tv" : "movie";
  const genre = sp.genre || "all";
  const year = sp.year || "all";
  const sort = sp.sort || "popularity.desc";
  const minRating = Number(sp.rating || "0");
  const page = Math.max(1, Number(sp.page || "1"));

  const [genres, items] = await Promise.all([
    getTmdbGenres(mediaType),
    getDiscoverMedia({
      mediaType,
      genre,
      year,
      minRating,
      sortBy: sort,
      page,
    }),
  ]);

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 pb-24 pt-24 sm:px-8">
      <div className="space-y-1">
        <h1 className="font-display text-3xl font-bold tracking-tight text-[#FAFAFA]">
          Discover
        </h1>
        <p className="text-sm text-[#A1A1AA]">
          Combine media format, genre, release year, and rating thresholds.
        </p>
      </div>

      <NetworkHubsStrip compact />

      <FilterBar
        mediaType={mediaType}
        showTypeToggle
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
