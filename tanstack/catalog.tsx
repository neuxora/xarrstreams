import { ClientOnly } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { setResponseHeaders } from "@tanstack/react-start/server";
import { z } from "zod";
import { HeroBanner } from "@/components/home/HeroBanner";
import { MediaCarousel } from "@/components/home/MediaCarousel";
import { CatalogHeader } from "@/components/media/CatalogHeader";
import { FilterableCatalog } from "@/components/media/FilterableCatalog";
import { getDiscoverMedia, getHeroLogoForItem, getTmdbGenres } from "@/lib/tmdb";
import { cacheHeaders } from "./page";

const GENRE_ROWS = {
  movie: [
    { title: "Action", genre: "28" },
    { title: "Thriller", genre: "53" },
  ],
  tv: [
    { title: "Drama", genre: "18" },
    { title: "Sci-Fi & Fantasy", genre: "10765" },
  ],
};

export const getCatalog = createServerFn({ method: "GET" })
  .validator(z.enum(["movie", "tv"]))
  .handler(async ({ data: mediaType }) => {
    const [genres, popular, topRated, ...rows] = await Promise.all([
      getTmdbGenres(mediaType),
      getDiscoverMedia({ mediaType, sortBy: "popularity.desc", page: 1 }),
      getDiscoverMedia({ mediaType, sortBy: "vote_average.desc", page: 1 }),
      ...GENRE_ROWS[mediaType].map(({ genre }) =>
        getDiscoverMedia({ mediaType, genre, sortBy: "popularity.desc", page: 1 })
      ),
    ]);
    setResponseHeaders(
      new Headers(
        cacheHeaders(43200, [popular, topRated, ...rows].every((row) => row.length > 0))
      )
    );
    const heroItems = await Promise.all(
      popular.slice(0, 5).map(async (item) => ({
        ...item,
        logoUrl: await getHeroLogoForItem(mediaType, item.id),
      }))
    );
    return {
      mediaType,
      genres,
      popular,
      topRated,
      heroItems,
      genreRows: GENRE_ROWS[mediaType].map(({ title }, i) => ({ title, items: rows[i] })),
    };
  });

export function CatalogPage({
  mediaType,
  genres,
  popular,
  topRated,
  heroItems,
  genreRows,
}: Awaited<ReturnType<typeof getCatalog>>) {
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

      {/* Di bawah layar dan tak terlihat sebelum JS jalan; grid katalog di bawahnya tetap dari server. */}
      <ClientOnly>
        {[{ title: "Highest Rated", items: topRated }, ...genreRows].map(
          (row) =>
            row.items.length > 0 && (
              <MediaCarousel key={row.title} title={row.title} items={row.items.slice(0, 16)} />
            )
        )}
      </ClientOnly>

      <div className="mx-auto max-w-7xl space-y-6 px-4 sm:px-8">
        <CatalogHeader kind={mediaType === "tv" ? "tv" : "movies"} />
        <FilterableCatalog
          initialMediaType={mediaType}
          movieGenres={genres}
          tvGenres={mediaType === "tv" ? genres : undefined}
          initialItems={popular}
        />
      </div>
    </div>
  );
}
