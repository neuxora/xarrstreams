import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NetworkHubClient } from "@/components/hub/NetworkHubClient";
import { getNetworkHubBySlug } from "@/lib/hubs";
import { getDiscoverMedia } from "@/lib/tmdb";

export const revalidate = 86400;

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const hub = getNetworkHubBySlug(slug);
  if (!hub) {
    return { title: "Hub Not Found" };
  }
  return {
    title: `${hub.name} Hub — Curated Catalog`,
    description: `${hub.tagline}. Stream curated ${hub.name} movies and series on XarrStreams.`,
  };
}

export default async function NetworkHubPage({ params }: Props) {
  const { slug } = await params;
  const hub = getNetworkHubBySlug(slug);
  if (!hub) {
    notFound();
  }

  const [movies, tvShows] = await Promise.all([
    hub.supportMovies
      ? getDiscoverMedia({
          mediaType: "movie",
          watchProvider: hub.watchProvider,
          withCompanies: hub.withCompanies,
          sortBy: "popularity.desc",
          page: 1,
        })
      : Promise.resolve([]),
    hub.supportTv
      ? getDiscoverMedia({
          mediaType: "tv",
          watchProvider: hub.withNetworks ? undefined : hub.watchProvider,
          withNetworks: hub.withNetworks,
          withCompanies: hub.withCompanies,
          sortBy: "popularity.desc",
          page: 1,
        })
      : Promise.resolve([]),
  ]);

  return (
    <NetworkHubClient
      hub={hub}
      initialMovies={movies}
      initialTvShows={tvShows}
    />
  );
}
