import { createFileRoute } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { setResponseHeaders } from "@tanstack/react-start/server";
import { z } from "zod";
import WatchLoading from "@/components/player/WatchLoading";
import { WatchPageClient } from "@/components/player/WatchPageClient";
import { getCollectionDetail, getMovieDetail } from "@/lib/tmdb";
import { cacheHeaders, pageHead } from "../../../page";

const getMovie = createServerFn({ method: "GET" })
  .validator(z.number())
  .handler(async ({ data: id }) => {
    const movie = await getMovieDetail(id);
    const collection = movie?.collection
      ? await getCollectionDetail(movie.collection.id)
      : null;
    const complete = Boolean(movie && (!movie.collection || collection));
    setResponseHeaders(new Headers(cacheHeaders(86400, complete)));
    return { id, movie, collectionParts: collection?.parts || [] };
  });

export const Route = createFileRoute("/watch/movie/$id")({
  loader: ({ params }) => getMovie({ data: Number(params.id) || 438631 }),
  head: ({ loaderData, params }) => {
    const movie = loaderData?.movie;
    if (!movie) {
      return pageHead(
        `Movie #${params.id} — Watch & Download | XarrStreams`,
        "Watch and download movies on XarrStreams."
      );
    }
    const description = movie.overview.slice(0, 160);
    return pageHead(
      `${movie.title}${movie.year ? ` (${movie.year})` : ""} — Watch & Download | XarrStreams`,
      description,
      {
        title: `${movie.title} | XarrStreams`,
        description,
        image: movie.backdropUrl || movie.posterUrl || "/logo-full.jpg",
        width: 1280,
        height: 720,
        alt: movie.title,
        type: "video.movie",
      }
    );
  },
  pendingComponent: WatchLoading,
  component: WatchMoviePage,
});

function WatchMoviePage() {
  const { id, movie, collectionParts } = Route.useLoaderData();
  return (
    <WatchPageClient
      mediaType="movie"
      id={id}
      title={movie?.title || `Movie #${id}`}
      overview={movie?.overview || ""}
      posterUrl={movie?.posterUrl || null}
      backdropUrl={movie?.backdropUrl || null}
      logoUrl={movie?.logoUrl || null}
      rating={movie?.rating || 0}
      year={movie?.year || ""}
      genres={(movie?.genres || []).map((g) => g.name)}
      cast={movie?.cast || []}
      recommendations={movie?.recommendations || []}
      collection={movie?.collection || null}
      collectionParts={collectionParts}
      reviews={movie?.reviews || []}
    />
  );
}
