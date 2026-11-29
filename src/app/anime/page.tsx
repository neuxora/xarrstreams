import type { Metadata } from "next";
import { HeroBanner } from "@/components/home/HeroBanner";
import { AnimeHubClient } from "@/components/anime/AnimeHubClient";
import {
  getAiringSchedule,
  getAnimeByStudio,
  getAnimeMovies,
  getCurrentAnimeSeason,
  getSeasonalAnime,
  getTopAllTimeAnime,
  getTrendingAnime,
} from "@/lib/anilist";

export const revalidate = 21600;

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

  const [
    trendingAnime,
    airingToday,
    winter,
    spring,
    summer,
    fall,
    topAllTime,
    animeMovies,
    ...studioResults
  ] = await Promise.all([
    getTrendingAnime(12),
    getAiringSchedule(),
    getSeasonalAnime("WINTER", year, 12),
    getSeasonalAnime("SPRING", year, 12),
    getSeasonalAnime("SUMMER", year, 12),
    getSeasonalAnime("FALL", year, 12),
    getTopAllTimeAnime(18),
    getAnimeMovies(18),
    ...STUDIOS.map((s) => getAnimeByStudio(s)),
  ]);

  const studioMap = Object.fromEntries(
    STUDIOS.map((studio, idx) => [studio, studioResults[idx] || []])
  );

  return (
    <div className="space-y-10 pb-20">
      <HeroBanner items={trendingAnime.slice(0, 5)} />

      <AnimeHubClient
        airingToday={airingToday}
        initialSeason={season}
        initialYear={year}
        seasonalByTab={{
          WINTER: winter,
          SPRING: spring,
          SUMMER: summer,
          FALL: fall,
        }}
        studioMap={studioMap}
        topAllTime={topAllTime}
        animeMovies={animeMovies}
      />
    </div>
  );
}
