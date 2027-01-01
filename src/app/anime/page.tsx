import type { Metadata } from "next";
import { AnimeHubClient } from "@/components/anime/AnimeHubClient";
import { getAnimeHubData, getCurrentAnimeSeason } from "@/lib/anilist";
import { shortenPageCache } from "@/lib/short-cache";

export const revalidate = 43200;

export const metadata: Metadata = {
  title: "Anime Hub — Seasonal, Airing & Top Anime",
  description:
    "Explore trending seasonal anime, live airing countdowns, top-rated series, anime films, and studio catalogs on XarrStreams.",
};

const INITIAL_STUDIOS = ["MAPPA"] as const;

export default async function AnimeHubPage() {
  const { season, year } = getCurrentAnimeSeason();

  const {
    trendingAnime,
    airingToday,
    seasonalByTab,
    topAllTime,
    animeMovies,
    studioMap,
  } = await getAnimeHubData(year, INITIAL_STUDIOS);
  if (trendingAnime.length === 0 || studioMap.MAPPA.length === 0) {
    await shortenPageCache();
  }

  return (
    <AnimeHubClient
      initialTrending={trendingAnime}
      airingToday={airingToday}
      initialSeason={season}
      initialYear={year}
      seasonalByTab={seasonalByTab}
      studioMap={studioMap}
      topAllTime={topAllTime}
      animeMovies={animeMovies}
    />
  );
}
