import type { Metadata } from "next";
import { WatchPageClient } from "@/components/player/WatchPageClient";
import { getCollectionDetail, getMovieDetail } from "@/lib/tmdb";
import { shortenPageCache } from "@/lib/short-cache";

interface Props {
  params: Promise<{ id: string }>;
}

export const revalidate = 86400;

export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const movie = await getMovieDetail(Number(id));
  if (!movie) {
    return {
      title: `Movie #${id} — Watch & Download`,
      description: "Watch and download movies on XarrStreams.",
    };
  }

  const image = movie.backdropUrl || movie.posterUrl || "/logo-full.jpg";

  return {
    title: `${movie.title}${movie.year ? ` (${movie.year})` : ""} — Watch & Download`,
    description: movie.overview.slice(0, 160),
    openGraph: {
      title: `${movie.title} | XarrStreams`,
      description: movie.overview.slice(0, 160),
      images: [{ url: image, width: 1280, height: 720, alt: movie.title }],
      type: "video.movie",
    },
    twitter: {
      card: "summary_large_image",
      title: `${movie.title} | XarrStreams`,
      description: movie.overview.slice(0, 160),
      images: [image],
    },
  };
}

export default async function WatchMoviePage({ params }: Props) {
  const { id } = await params;
  const movieId = Number(id) || 438631;
  const movie = await getMovieDetail(movieId);
  const collectionDetail = movie?.collection
    ? await getCollectionDetail(movie.collection.id)
    : null;
  if (!movie || (movie.collection && !collectionDetail)) {
    await shortenPageCache();
  }

  return (
    <WatchPageClient
      mediaType="movie"
      id={movieId}
      title={movie?.title || `Movie #${movieId}`}
      overview={movie?.overview || ""}
      posterUrl={movie?.posterUrl || null}
      backdropUrl={movie?.backdropUrl || null}
      rating={movie?.rating || 0}
      year={movie?.year || ""}
      genres={(movie?.genres || []).map((g) => g.name)}
      cast={movie?.cast || []}
      recommendations={movie?.recommendations || []}
      collection={movie?.collection || null}
      collectionParts={collectionDetail?.parts || []}
      reviews={movie?.reviews || []}
    />
  );
}
