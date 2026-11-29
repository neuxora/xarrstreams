import type { Metadata } from "next";
import { CatalogHeader } from "@/components/media/CatalogHeader";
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
      <CatalogHeader kind="movies" />

      <FilterableCatalog
        initialMediaType="movie"
        movieGenres={genres}
        initialItems={items}
      />
    </div>
  );
}
