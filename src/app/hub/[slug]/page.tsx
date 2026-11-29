import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { CatalogGrid } from "@/components/media/CatalogGrid";
import { getNetworkHubBySlug } from "@/lib/hubs";
import { getDiscoverMedia } from "@/lib/tmdb";

export const revalidate = 3600;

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
    <div className="mx-auto max-w-7xl space-y-10 px-4 pb-24 pt-24 sm:px-8">
      <div className="space-y-4">
        <Link
          href="/discover"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#A1A1AA] transition-colors hover:text-[#FAFAFA]"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          Back to Discover
        </Link>

        <div className="rounded-3xl border border-white/[0.08] bg-[#121215] p-6 sm:p-8">
          <div className="flex flex-wrap items-center gap-3">
            <span
              aria-hidden="true"
              className="h-3 w-3 rounded-full"
              style={{ backgroundColor: hub.accent }}
            />
            <span className="rounded-full border border-white/10 bg-white/[0.05] px-3 py-0.5 text-xs font-medium text-[#D4D4D8]">
              {hub.badge}
            </span>
          </div>

          <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-[#FAFAFA] sm:text-4xl">
            {hub.name}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#A1A1AA] sm:text-base">
            {hub.tagline}
          </p>
        </div>
      </div>

      {movies.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-display text-xl font-semibold text-[#FAFAFA]">
            Popular Movies on {hub.name}
          </h2>
          <CatalogGrid items={movies.slice(0, 18)} />
        </section>
      )}

      {tvShows.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-display text-xl font-semibold text-[#FAFAFA]">
            Series on {hub.name}
          </h2>
          <CatalogGrid items={tvShows.slice(0, 18)} />
        </section>
      )}

      {movies.length === 0 && tvShows.length === 0 && (
        <CatalogGrid items={[]} />
      )}
    </div>
  );
}
