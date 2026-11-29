import type { Metadata } from "next";
import { CatalogGrid } from "@/components/media/CatalogGrid";
import { FilterBar } from "@/components/media/FilterBar";
import { getDiscoverMedia, getTmdbGenres } from "@/lib/tmdb";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Movies Catalog",
  description: "Explore trending, top-rated, and new release movies on XarrStreams.",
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

export default async function MoviesPage({ searchParams }: Props) {
  const sp = await searchParams;
  const genre = sp.genre || "all";
  const year = sp.year || "all";
  const sort = sp.sort || "popularity.desc";
  const minRating = Number(sp.rating || "0");
  const page = Math.max(1, Number(sp.page || "1"));

  const [genres, items] = await Promise.all([
    getTmdbGenres("movie"),
    getDiscoverMedia({
      mediaType: "movie",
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
          Movies
        </h1>
        <p className="text-sm text-[#A1A1AA]">
          Filter feature films by genre, release year, and viewer rating.
        </p>
      </div>

      <FilterBar
        mediaType="movie"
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
