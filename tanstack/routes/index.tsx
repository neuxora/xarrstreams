import { ClientOnly, createFileRoute } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { setResponseHeaders } from "@tanstack/react-start/server";
import { HeroBanner } from "@/components/home/HeroBanner";
import { BentoSpotlight } from "@/components/home/BentoSpotlight";
import { ContinueWatchingRow } from "@/components/home/ContinueWatchingRow";
import { BecauseYouWatchedRow } from "@/components/home/BecauseYouWatchedRow";
import { ComingSoonStrip } from "@/components/home/ComingSoonStrip";
import { MediaCarousel } from "@/components/home/MediaCarousel";
import { NetworkHubsStrip } from "@/components/home/NetworkHubsStrip";
import { StreamingProviderShelf } from "@/components/home/StreamingProviderShelf";
import { TastePickerRow } from "@/components/home/TastePickerRow";
import { TrendingAnimeRow } from "@/components/home/TrendingAnimeRow";
import {
  getDiscoverMedia,
  getHeroLogoForItem,
  getTrendingAll,
  getTrendingTv,
  getUpcomingMovies,
} from "@/lib/tmdb";
import type { MediaItem } from "@/types/media";
import { cacheHeaders, pageHead } from "../page";

function trimCarouselItems<T extends { overview: string }>(
  items: T[],
  limit = 16
): T[] {
  return items.slice(0, limit).map((item) => ({
    ...item,
    overview:
      item.overview.length > 200
        ? `${item.overview.slice(0, 197)}...`
        : item.overview,
  }));
}

const getHome = createServerFn({ method: "GET" }).handler(async () => {
  const [
    trendingAll,
    trendingTv,
    dramaTv,
    scifiTv,
    comedyTv,
    actionMovies,
    adventureMovies,
    thrillerMovies,
    animationTv,
    netflixCatalog,
    primeCatalog,
    upcomingMovies,
  ] = await Promise.all([
    getTrendingAll(),
    getTrendingTv(),
    getDiscoverMedia({ mediaType: "tv", genre: "18" }),
    getDiscoverMedia({ mediaType: "tv", genre: "10765" }),
    getDiscoverMedia({ mediaType: "tv", genre: "35" }),
    getDiscoverMedia({ mediaType: "movie", genre: "28" }),
    getDiscoverMedia({ mediaType: "movie", genre: "12" }),
    getDiscoverMedia({ mediaType: "movie", genre: "53" }),
    getDiscoverMedia({ mediaType: "tv", genre: "16" }),
    getDiscoverMedia({ mediaType: "movie", watchProvider: "8" }),
    getDiscoverMedia({ mediaType: "movie", watchProvider: "9|119" }),
    getUpcomingMovies(1),
  ]);

  const rows = [
    trendingAll,
    trendingTv,
    dramaTv,
    scifiTv,
    comedyTv,
    actionMovies,
    adventureMovies,
    thrillerMovies,
    animationTv,
    netflixCatalog,
    primeCatalog,
    upcomingMovies,
  ];
  setResponseHeaders(
    new Headers(cacheHeaders(43200, rows.every((row) => row.length > 0)))
  );

  const heroItems = await Promise.all(
    trendingAll.slice(0, 5).map(async (item) => {
      if (item.mediaType === "movie" || item.mediaType === "tv") {
        const logoUrl = await getHeroLogoForItem(item.mediaType, item.id);
        return { ...item, logoUrl };
      }
      return item;
    })
  );

  return {
    heroItems,
    top10Items: trimCarouselItems(trendingAll, 10),
    bentoItems:
      trendingAll.length >= 8 ? trimCarouselItems(trendingAll.slice(5, 10), 5) : [],
    trendingAll: trimCarouselItems(trendingAll),
    trendingTv: trimCarouselItems(trendingTv),
    dramaTv: trimCarouselItems(dramaTv),
    scifiTv: trimCarouselItems(scifiTv),
    comedyTv: trimCarouselItems(comedyTv),
    actionMovies: trimCarouselItems(actionMovies),
    adventureMovies: trimCarouselItems(adventureMovies),
    thrillerMovies: trimCarouselItems(thrillerMovies),
    animationTv: trimCarouselItems(animationTv),
    netflixCatalog: trimCarouselItems(netflixCatalog),
    primeCatalog: trimCarouselItems(primeCatalog),
    upcomingMovies: trimCarouselItems(upcomingMovies, 6),
  };
});

export const Route = createFileRoute("/")({
  loader: () => getHome(),
  head: () =>
    pageHead(
      "XarrStreams — Watch & Download Movies, TV Shows & Anime",
      "Editorial OTT streaming and download discovery platform for movies, TV series, and anime powered by TMDB and AniList."
    ),
  component: HomePage,
});

// AniList memblokir Cloudflare Workers (403), jadi baris anime diambil browser.
const NO_ANIME: MediaItem[] = [];

function HomePage() {
  const {
    heroItems,
    top10Items,
    bentoItems,
    trendingAll,
    trendingTv,
    dramaTv,
    scifiTv,
    comedyTv,
    actionMovies,
    adventureMovies,
    thrillerMovies,
    animationTv,
    netflixCatalog,
    primeCatalog,
    upcomingMovies,
  } = Route.useLoaderData();

  return (
    <div className="space-y-10 pb-20">
      <HeroBanner items={heroItems} />

      <ContinueWatchingRow />

      <BecauseYouWatchedRow />

      <MediaCarousel
        title="Top 10 Today"
        items={top10Items}
        variant="top10"
      />

      {bentoItems.length > 0 && (
        <BentoSpotlight items={bentoItems} />
      )}

      <TastePickerRow />

      <NetworkHubsStrip />

      <ComingSoonStrip items={upcomingMovies} />

      {trendingAll.length > 0 && (
        <MediaCarousel
          title="Trending now"
          items={trendingAll}
        />
      )}

      {/* Baris ini jauh di bawah layar dan baru terlihat setelah JS jalan (animasi opacity), jadi server tidak perlu merendernya. */}
      <ClientOnly>
        {trendingTv.length > 0 && (
          <MediaCarousel
            title="New seasons"
            items={trendingTv}
          />
        )}

        <TrendingAnimeRow initialItems={NO_ANIME} />

        {dramaTv.length > 0 && (
          <MediaCarousel
            title="Drama TV"
            items={dramaTv}
          />
        )}

        {scifiTv.length > 0 && (
          <MediaCarousel
            title="Sci-Fi & fantasy TV"
            items={scifiTv}
          />
        )}

        {comedyTv.length > 0 && (
          <MediaCarousel
            title="Comedy TV"
            items={comedyTv}
          />
        )}

        {actionMovies.length > 0 && (
          <MediaCarousel
            title="Action movies"
            items={actionMovies}
          />
        )}

        {adventureMovies.length > 0 && (
          <MediaCarousel
            title="Adventure movies"
            items={adventureMovies}
          />
        )}

        {thrillerMovies.length > 0 && (
          <MediaCarousel
            title="Thriller movies"
            items={thrillerMovies}
          />
        )}

        {animationTv.length > 0 && (
          <MediaCarousel
            title="Animation TV"
            items={animationTv}
          />
        )}

        <StreamingProviderShelf
          initialByProvider={{
            netflix: netflixCatalog,
            "prime-video": primeCatalog,
          }}
        />
      </ClientOnly>
    </div>
  );
}
