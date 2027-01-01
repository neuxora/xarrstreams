import { createFileRoute } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { setResponseHeaders } from "@tanstack/react-start/server";
import { CatalogHeader } from "@/components/media/CatalogHeader";
import { FilterableCatalog } from "@/components/media/FilterableCatalog";
import { NetworkHubsStrip } from "@/components/home/NetworkHubsStrip";
import { getDiscoverMedia, getTmdbGenres } from "@/lib/tmdb";
import { cacheHeaders, pageHead } from "../page";

const getDiscover = createServerFn({ method: "GET" }).handler(async () => {
  const [movieGenres, tvGenres, items] = await Promise.all([
    getTmdbGenres("movie"),
    getTmdbGenres("tv"),
    getDiscoverMedia({ mediaType: "movie", sortBy: "popularity.desc", page: 1 }),
  ]);
  setResponseHeaders(new Headers(cacheHeaders(43200, items.length > 0)));
  return { movieGenres, tvGenres, items };
});

export const Route = createFileRoute("/discover")({
  loader: () => getDiscover(),
  head: () =>
    pageHead(
      "Discover | XarrStreams",
      "Multi-parameter discovery across movies and TV shows on XarrStreams."
    ),
  component: DiscoverPage,
});

function DiscoverPage() {
  const { movieGenres, tvGenres, items } = Route.useLoaderData();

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
