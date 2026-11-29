import type { Metadata } from "next";
import { CatalogHeader } from "@/components/media/CatalogHeader";
import { FilterableCatalog } from "@/components/media/FilterableCatalog";
import { getDiscoverMedia, getTmdbGenres } from "@/lib/tmdb";

export const revalidate = 43200;

export const metadata: Metadata = {
  title: "TV Shows Catalog",
  description: "Explore trending series, dramas, sci-fi, and new seasons on XarrStreams.",
};

export default async function TvPage() {
  const [genres, items] = await Promise.all([
    getTmdbGenres("tv"),
    getDiscoverMedia({
      mediaType: "tv",
      sortBy: "popularity.desc",
      page: 1,
    }),
  ]);

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 pb-24 pt-24 sm:px-8">
      <CatalogHeader kind="tv" />

      <FilterableCatalog
        initialMediaType="tv"
        movieGenres={genres}
        tvGenres={genres}
        initialItems={items}
      />
    </div>
  );
}
