import { createFileRoute } from "@tanstack/react-router";
import DmcaPage from "@/app/dmca/page";
import { cacheHeaders, pageHead } from "../page";

export const Route = createFileRoute("/dmca")({
  headers: () => cacheHeaders(86400),
  head: () =>
    pageHead(
      "DMCA & Legal Disclaimer | XarrStreams",
      "Zero-media-hosting policy, TMDB & AniList attribution, and DMCA takedown procedure for XarrStreams."
    ),
  component: DmcaPage,
});
