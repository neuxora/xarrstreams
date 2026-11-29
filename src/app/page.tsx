import { HeroBanner } from "@/components/home/HeroBanner";
import { ContinueWatchingRow } from "@/components/home/ContinueWatchingRow";
import { BecauseYouWatchedRow } from "@/components/home/BecauseYouWatchedRow";
import { ComingSoonStrip } from "@/components/home/ComingSoonStrip";
import { MediaCarousel } from "@/components/home/MediaCarousel";
import { NetworkHubsStrip } from "@/components/home/NetworkHubsStrip";
import { TastePickerRow } from "@/components/home/TastePickerRow";
import { getTrendingAnime } from "@/lib/anilist";
import {
  getDiscoverMedia,
  getHeroLogoForItem,
  getTrendingAll,
  getTrendingTv,
  getUpcomingMovies,
} from "@/lib/tmdb";

export const revalidate = 21600;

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

  const top10Items =
    trendingAll.length > 0 ? trendingAll.slice(0, 10) : trendingAnime.slice(0, 10);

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

      <TastePickerRow />

      <NetworkHubsStrip />

      <ComingSoonStrip items={upcomingMovies} />

      {trendingAll.length > 0 && (
        <MediaCarousel title="Trending now" items={trendingAll} />
      )}

      {trendingTv.length > 0 && (
        <MediaCarousel title="New seasons" items={trendingTv} />
      )}

      {trendingAnime.length > 0 && (
        <MediaCarousel title="Trending Anime" items={trendingAnime} />
      )}

      {dramaTv.length > 0 && (
        <MediaCarousel title="Drama TV" items={dramaTv} />
      )}

      {scifiTv.length > 0 && (
        <MediaCarousel title="Sci-Fi & fantasy TV" items={scifiTv} />
      )}

      {comedyTv.length > 0 && (
        <MediaCarousel title="Comedy TV" items={comedyTv} />
      )}

      {actionMovies.length > 0 && (
        <MediaCarousel title="Action movies" items={actionMovies} />
      )}

      {adventureMovies.length > 0 && (
        <MediaCarousel title="Adventure movies" items={adventureMovies} />
      )}

      {thrillerMovies.length > 0 && (
        <MediaCarousel title="Thriller movies" items={thrillerMovies} />
      )}

      {animationTv.length > 0 && (
        <MediaCarousel title="Animation TV" items={animationTv} />
      )}

      {netflixCatalog.length > 0 && (
        <MediaCarousel title="Netflix" items={netflixCatalog} />
      )}

      {primeCatalog.length > 0 && (
        <MediaCarousel title="Prime Video" items={primeCatalog} />
      )}
    </div>
  );
}
