import { createFileRoute } from "@tanstack/react-router";
import { CatalogPage, getCatalog } from "../catalog";
import { pageHead } from "../page";

export const Route = createFileRoute("/movies")({
  loader: () => getCatalog({ data: "movie" }),
  head: () =>
    pageHead(
      "Movies Catalog | XarrStreams",
      "Explore trending, top-rated, and new release movies on XarrStreams."
    ),
  component: MoviesPage,
});

function MoviesPage() {
  return <CatalogPage {...Route.useLoaderData()} />;
}
