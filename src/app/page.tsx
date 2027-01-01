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
import { getTrendingAnime } from "@/lib/anilist";
import {
  getDiscoverMedia,
  getHeroLogoForItem,
  getTrendingAll,
  getTrendingTv,
  getUpcomingMovies,
} from "@/lib/tmdb";
import { shortenPageCache } from "@/lib/short-cache";

export const revalidate = 43200;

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

export default async function HomePage() {
  const [
    trendingAll,
    trendingTv,
    trendingAnime,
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
    getTrendingAnime(16),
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
    trendingAnime,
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
  if (rows.some((row) => row.length === 0)) await shortenPageCache();

  const rawSpotlights =
    trendingAll.length > 0 ? trendingAll.slice(0, 5) : trendingAnime.slice(0, 5);

  const heroItems = await Promise.all(
    rawSpotlights.map(async (item) => {
      if (item.mediaType === "movie" || item.mediaType === "tv") {
        const logoUrl = await getHeroLogoForItem(item.mediaType, item.id);
        return { ...item, logoUrl };
      }
      return item;
    })
  );

  const top10Items = trimCarouselItems(
    trendingAll.length > 0 ? trendingAll : trendingAnime,
    10
  );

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

      {trendingAll.length >= 8 && (
        <BentoSpotlight items={trimCarouselItems(trendingAll.slice(5, 10), 5)} />
      )}

      <TastePickerRow />

      <NetworkHubsStrip />

      <ComingSoonStrip items={trimCarouselItems(upcomingMovies, 6)} />

      {trendingAll.length > 0 && (
        <MediaCarousel
          title="Trending now"
          items={trimCarouselItems(trendingAll)}
        />
      )}

      {trendingTv.length > 0 && (
        <MediaCarousel
          title="New seasons"
          items={trimCarouselItems(trendingTv)}
        />
      )}

      <TrendingAnimeRow initialItems={trimCarouselItems(trendingAnime)} />

      {dramaTv.length > 0 && (
        <MediaCarousel
          title="Drama TV"
          items={trimCarouselItems(dramaTv)}
        />
      )}

      {scifiTv.length > 0 && (
        <MediaCarousel
          title="Sci-Fi & fantasy TV"
          items={trimCarouselItems(scifiTv)}
        />
      )}

      {comedyTv.length > 0 && (
        <MediaCarousel
          title="Comedy TV"
          items={trimCarouselItems(comedyTv)}
        />
      )}

      {actionMovies.length > 0 && (
        <MediaCarousel
          title="Action movies"
          items={trimCarouselItems(actionMovies)}
        />
      )}

      {adventureMovies.length > 0 && (
        <MediaCarousel
          title="Adventure movies"
          items={trimCarouselItems(adventureMovies)}
        />
      )}

      {thrillerMovies.length > 0 && (
        <MediaCarousel
          title="Thriller movies"
          items={trimCarouselItems(thrillerMovies)}
        />
      )}

      {animationTv.length > 0 && (
        <MediaCarousel
          title="Animation TV"
          items={trimCarouselItems(animationTv)}
        />
      )}

      <StreamingProviderShelf
        initialByProvider={{
          netflix: trimCarouselItems(netflixCatalog),
          "prime-video": trimCarouselItems(primeCatalog),
        }}
      />
    </div>
  );
}
