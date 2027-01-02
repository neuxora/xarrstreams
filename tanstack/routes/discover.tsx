import { createFileRoute } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { setResponseHeaders } from "@tanstack/react-start/server";
import { DiscoverStage } from "@/components/media/DiscoverStage";
import { getDiscoverMedia } from "@/lib/tmdb";
import { cacheHeaders, pageHead } from "../page";

const getDiscover = createServerFn({ method: "GET" }).handler(async () => {
  const movies = await getDiscoverMedia({
    mediaType: "movie",
    sortBy: "popularity.desc",
    page: 1,
  });
  setResponseHeaders(new Headers(cacheHeaders(43200, movies.length > 0)));
  return { movies };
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
  return <DiscoverStage {...Route.useLoaderData()} />;
}
