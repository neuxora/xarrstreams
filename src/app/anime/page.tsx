import type { Metadata } from "next";
import { HeroBanner } from "@/components/home/HeroBanner";
import { AnimeHubClient } from "@/components/anime/AnimeHubClient";
import { getAnimeHubData, getCurrentAnimeSeason } from "@/lib/anilist";

export const revalidate = 43200;

export const metadata: Metadata = {
  title: "Anime Hub — Seasonal, Airing & Top Anime",
  description:
    "Explore trending seasonal anime, live airing countdowns, top-rated series, anime films, and studio catalogs on XarrStreams.",
};

const STUDIOS = [
  "MAPPA",
  "ufotable",
  "Wit Studio",
  "Madhouse",
  "Bones",
  "Kyoto Animation",
  "A-1 Pictures",
  "CloverWorks",
];

export default async function AnimeHubPage() {
  const { season, year } = getCurrentAnimeSeason();

  const {
    trendingAnime,
    airingToday,
    seasonalByTab,
    topAllTime,
    animeMovies,
    studioMap,
  } = await getAnimeHubData(year, STUDIOS);

  return (
    <div className="space-y-10 pb-20">
      <HeroBanner items={trendingAnime.slice(0, 5)} />

      <AnimeHubClient
        airingToday={airingToday}
        initialSeason={season}
        initialYear={year}
        seasonalByTab={seasonalByTab}
        studioMap={studioMap}
        topAllTime={topAllTime}
        animeMovies={animeMovies}
      />
    </div>
  );
}
