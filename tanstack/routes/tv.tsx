import { createFileRoute } from "@tanstack/react-router";
import { CatalogWall } from "@/components/media/CatalogWall";
import { getCatalog } from "../catalog";
import { pageHead } from "../page";

export const Route = createFileRoute("/tv")({
  loader: () => getCatalog({ data: "tv" }),
  head: () =>
    pageHead(
      "TV Shows Catalog | XarrStreams",
      "Explore trending series, dramas, sci-fi, and new seasons on XarrStreams."
    ),
  component: TvPage,
});

function TvPage() {
  return <CatalogWall {...Route.useLoaderData()} />;
}
