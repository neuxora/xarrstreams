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
  title: "Movies Catalog",
  description:
    "Explore trending, top-rated, and new release movies on XarrStreams.",
};

export default async function MoviesPage() {
  const [genres, popular, topRated, actionMovies, thrillerMovies] =
    await Promise.all([
      getTmdbGenres("movie"),
      getDiscoverMedia({
        mediaType: "movie",
        sortBy: "popularity.desc",
        page: 1,
      }),
      getDiscoverMedia({
        mediaType: "movie",
        sortBy: "vote_average.desc",
        page: 1,
      }),
      getDiscoverMedia({
        mediaType: "movie",
        genre: "28",
        sortBy: "popularity.desc",
        page: 1,
      }),
      getDiscoverMedia({
        mediaType: "movie",
        genre: "53",
        sortBy: "popularity.desc",
        page: 1,
      }),
    ]);

  const rows = [popular, topRated, actionMovies, thrillerMovies];
  if (rows.some((row) => row.length === 0)) await shortenPageCache();

  const rawHero = popular.slice(0, 5);
  const heroItems = await Promise.all(
    rawHero.map(async (item) => {
      const logoUrl = await getHeroLogoForItem("movie", item.id);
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

      {actionMovies.length > 0 && (
        <MediaCarousel title="Action" items={actionMovies.slice(0, 16)} />
      )}

      {thrillerMovies.length > 0 && (
        <MediaCarousel title="Thriller" items={thrillerMovies.slice(0, 16)} />
      )}

      <div className="mx-auto max-w-7xl space-y-6 px-4 sm:px-8">
        <CatalogHeader kind="movies" />
        <FilterableCatalog
          initialMediaType="movie"
          movieGenres={genres}
          initialItems={popular}
        />
      </div>
    </div>
  );
}
