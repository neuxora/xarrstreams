import { createFileRoute } from "@tanstack/react-router";
import MyListPage from "@/components/media/MyListPage";
import { cacheHeaders, pageHead } from "../page";

export const Route = createFileRoute("/my-list")({
  headers: () => cacheHeaders(86400),
  head: () =>
    pageHead(
      "XarrStreams — Watch & Download Movies, TV Shows & Anime",
      "Editorial OTT streaming and download discovery platform for movies, TV series, and anime powered by TMDB and AniList."
    ),
  component: MyListPage,
});
