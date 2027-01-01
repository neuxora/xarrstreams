import type { Metadata } from "next";
import { WatchPageClient } from "@/components/player/WatchPageClient";
import { getTvDetail, getTvSeasonDetail } from "@/lib/tmdb";
import { shortenPageCache } from "@/lib/short-cache";

interface Props {
  params: Promise<{ id: string; season: string; episode: string }>;
}

export const revalidate = 43200;

export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id, season, episode } = await params;
  const tv = await getTvDetail(Number(id));
  if (!tv) {
    return {
      title: `Series #${id} S${season}E${episode} — Watch & Download`,
      description: "Watch and download TV series on XarrStreams.",
    };
  }

  const image = tv.backdropUrl || tv.posterUrl || "/logo-full.jpg";

  return {
    title: `${tv.title} S${season}E${episode} — Watch & Download`,
    description: tv.overview.slice(0, 160),
    openGraph: {
      title: `${tv.title} S${season}E${episode} | XarrStreams`,
      description: tv.overview.slice(0, 160),
      images: [{ url: image, width: 1280, height: 720, alt: tv.title }],
      type: "video.episode",
    },
    twitter: {
      card: "summary_large_image",
      title: `${tv.title} S${season}E${episode} | XarrStreams`,
      description: tv.overview.slice(0, 160),
      images: [image],
    },
  };
}

export default async function WatchTvPage({ params }: Props) {
  const { id, season, episode } = await params;
  const tvId = Number(id) || 1399;
  const seasonNum = Math.max(1, Number(season) || 1);
  const episodeNum = Math.max(1, Number(episode) || 1);

  const [tv, episodes] = await Promise.all([
    getTvDetail(tvId),
    getTvSeasonDetail(tvId, seasonNum),
  ]);
  if (!tv || episodes.length === 0) await shortenPageCache();

  return (
    <WatchPageClient
      mediaType="tv"
      id={tvId}
      title={tv?.title || `Series #${tvId}`}
      overview={tv?.overview || ""}
      posterUrl={tv?.posterUrl || null}
      backdropUrl={tv?.backdropUrl || null}
      rating={tv?.rating || 0}
      year={tv?.year || ""}
      genres={(tv?.genres || []).map((g) => g.name)}
      season={seasonNum}
      episode={episodeNum}
      tvSeasons={tv?.seasons || []}
      tvEpisodes={episodes}
      cast={tv?.cast || []}
      recommendations={tv?.recommendations || []}
      reviews={tv?.reviews || []}
    />
  );
}
