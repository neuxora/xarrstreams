import type { Metadata } from "next";
import { CatalogHeader } from "@/components/media/CatalogHeader";
import { FilterableCatalog } from "@/components/media/FilterableCatalog";
import { NetworkHubsStrip } from "@/components/home/NetworkHubsStrip";
import { getDiscoverMedia, getTmdbGenres } from "@/lib/tmdb";
import { shortenPageCache } from "@/lib/short-cache";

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
  if (items.length === 0) await shortenPageCache();

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 pb-24 pt-24 sm:px-8">
      <CatalogHeader kind="discover" />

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
