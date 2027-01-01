import { createFileRoute } from "@tanstack/react-router";
import { AnimeHubClient } from "@/components/anime/AnimeHubClient";
import { getCurrentAnimeSeason } from "@/lib/anilist";
import { cacheHeaders, pageHead } from "../page";

// AniList memblokir Cloudflare Workers (403), jadi AnimeHubClient mengambil datanya dari browser.
const EMPTY_HUB = {
  initialTrending: [],
  airingToday: [],
  seasonalByTab: { WINTER: [], SPRING: [], SUMMER: [], FALL: [] },
  studioMap: {},
  topAllTime: [],
  animeMovies: [],
};

export const Route = createFileRoute("/anime")({
  loader: () => getCurrentAnimeSeason(),
  headers: () => cacheHeaders(43200),
  head: () =>
    pageHead(
      "Anime Hub — Seasonal, Airing & Top Anime | XarrStreams",
      "Explore trending seasonal anime, live airing countdowns, top-rated series, anime films, and studio catalogs on XarrStreams."
    ),
  component: AnimeHubPage,
});

function AnimeHubPage() {
  const { season, year } = Route.useLoaderData();
  return <AnimeHubClient {...EMPTY_HUB} initialSeason={season} initialYear={year} />;
}
