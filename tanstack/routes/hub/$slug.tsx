import { createFileRoute, notFound } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { setResponseHeaders } from "@tanstack/react-start/server";
import { z } from "zod";
import HubLoading from "@/components/hub/HubLoading";
import { NetworkHubClient } from "@/components/hub/NetworkHubClient";
import { getNetworkHubBySlug } from "@/lib/hubs";
import { getDiscoverMedia } from "@/lib/tmdb";
import { cacheHeaders, pageHead } from "../../page";

const getHub = createServerFn({ method: "GET" })
  .validator(z.string())
  .handler(async ({ data: slug }) => {
    const hub = getNetworkHubBySlug(slug);
    if (!hub) throw notFound();

    const [movies, tvShows] = await Promise.all([
      hub.supportMovies
        ? getDiscoverMedia({
            mediaType: "movie",
            watchProvider: hub.watchProvider,
            withCompanies: hub.withCompanies,
            sortBy: "popularity.desc",
            page: 1,
          })
        : [],
      hub.supportTv
        ? getDiscoverMedia({
            mediaType: "tv",
            watchProvider: hub.withNetworks ? undefined : hub.watchProvider,
            withNetworks: hub.withNetworks,
            withCompanies: hub.withCompanies,
            sortBy: "popularity.desc",
            page: 1,
          })
        : [],
    ]);
    const complete =
      (!hub.supportMovies || movies.length > 0) && (!hub.supportTv || tvShows.length > 0);
    setResponseHeaders(new Headers(cacheHeaders(86400, complete)));
    return { hub, movies, tvShows };
  });

export const Route = createFileRoute("/hub/$slug")({
  loader: ({ params }) => getHub({ data: params.slug }),
  head: ({ loaderData }) =>
    loaderData
      ? pageHead(
          `${loaderData.hub.name} Hub — Curated Catalog | XarrStreams`,
          `${loaderData.hub.tagline}. Stream curated ${loaderData.hub.name} movies and series on XarrStreams.`
        )
      : {},
  pendingComponent: HubLoading,
  component: NetworkHubPage,
});

function NetworkHubPage() {
  const { hub, movies, tvShows } = Route.useLoaderData();
  return <NetworkHubClient hub={hub} initialMovies={movies} initialTvShows={tvShows} />;
}
