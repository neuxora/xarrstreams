import type { Metadata } from "next";
import { HeroBanner } from "@/components/home/HeroBanner";
import { MediaCarousel } from "@/components/home/MediaCarousel";
import { CatalogHeader } from "@/components/media/CatalogHeader";
import { FilterableCatalog } from "@/components/media/FilterableCatalog";
import {
  getDiscoverMedia,
  getHeroLogoForItem,
  getTmdbGenres,
} from "@/lib/tmdb";
import { shortenPageCache } from "@/lib/short-cache";

export const revalidate = 43200;

export const metadata: Metadata = {
  title: "TV Shows Catalog",
  description:
    "Explore trending series, dramas, sci-fi, and new seasons on XarrStreams.",
};

export default async function TvPage() {
  const [genres, popular, topRated, dramaSeries, scifiSeries] =
    await Promise.all([
      getTmdbGenres("tv"),
      getDiscoverMedia({
        mediaType: "tv",
        sortBy: "popularity.desc",
        page: 1,
      }),
      getDiscoverMedia({
        mediaType: "tv",
        sortBy: "vote_average.desc",
        page: 1,
      }),
      getDiscoverMedia({
        mediaType: "tv",
        genre: "18",
        sortBy: "popularity.desc",
        page: 1,
      }),
      getDiscoverMedia({
        mediaType: "tv",
        genre: "10765",
        sortBy: "popularity.desc",
        page: 1,
      }),
    ]);

  const rows = [popular, topRated, dramaSeries, scifiSeries];
  if (rows.some((row) => row.length === 0)) await shortenPageCache();

  const rawHero = popular.slice(0, 5);
  const heroItems = await Promise.all(
    rawHero.map(async (item) => {
      const logoUrl = await getHeroLogoForItem("tv", item.id);
      return { ...item, logoUrl };
    })
  );

  return (
    <div
      className={
        heroItems.length > 0 ? "space-y-10 pb-24" : "space-y-10 pb-24 pt-24"
      }
    >
      {heroItems.length > 0 && <HeroBanner items={heroItems} />}

      {popular.length > 0 && (
        <MediaCarousel
          title="Top 10 Today"
          items={popular.slice(0, 10)}
          variant="top10"
        />
      )}

      {topRated.length > 0 && (
        <MediaCarousel title="Highest Rated" items={topRated.slice(0, 16)} />
      )}

      {dramaSeries.length > 0 && (
        <MediaCarousel title="Drama" items={dramaSeries.slice(0, 16)} />
      )}

      {scifiSeries.length > 0 && (
        <MediaCarousel
          title="Sci-Fi & Fantasy"
          items={scifiSeries.slice(0, 16)}
        />
      )}

      <div className="mx-auto max-w-7xl space-y-6 px-4 sm:px-8">
        <CatalogHeader kind="tv" />
        <FilterableCatalog
          initialMediaType="tv"
          movieGenres={genres}
          tvGenres={genres}
          initialItems={popular}
        />
      </div>
    </div>
  );
}
