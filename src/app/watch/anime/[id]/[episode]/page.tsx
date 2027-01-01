import type { Metadata } from "next";
import { WatchPageClient } from "@/components/player/WatchPageClient";
import { getAnimeDetail } from "@/lib/anilist";
import { shortenPageCache } from "@/lib/short-cache";

interface Props {
  params: Promise<{ id: string; episode: string }>;
}

export const revalidate = 43200;

export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id, episode } = await params;
  const anime = await getAnimeDetail(Number(id));
  if (!anime) {
    return {
      title: `Anime #${id} Episode ${episode} — Watch & Download`,
      description: "Watch and download anime with SUB & DUB on XarrStreams.",
    };
  }

  const image = anime.backdropUrl || anime.posterUrl || "/logo-full.jpg";

  return {
    title: `${anime.title} Ep ${episode} — Watch & Download`,
    description: anime.overview.slice(0, 160),
    openGraph: {
      title: `${anime.title} Episode ${episode} | XarrStreams`,
      description: anime.overview.slice(0, 160),
      images: [{ url: image, width: 1280, height: 720, alt: anime.title }],
      type: "video.episode",
    },
    twitter: {
      card: "summary_large_image",
      title: `${anime.title} Episode ${episode} | XarrStreams`,
      description: anime.overview.slice(0, 160),
      images: [image],
    },
  };
}

export default async function WatchAnimePage({ params }: Props) {
  const { id, episode } = await params;
  const animeId = Number(id) || 16498;
  const episodeNum = Math.max(1, Number(episode) || 1);
  const anime = await getAnimeDetail(animeId);
  if (!anime) await shortenPageCache();

  return (
    <WatchPageClient
      mediaType="anime"
      id={animeId}
      malId={anime?.idMal ?? null}
      title={anime?.title || `Anime #${animeId}`}
      subtitle={anime?.nativeTitle || undefined}
      overview={anime?.overview || ""}
      posterUrl={anime?.posterUrl || null}
      backdropUrl={anime?.backdropUrl || null}
      rating={anime?.rating || 0}
      year={anime?.seasonYear ? String(anime.seasonYear) : ""}
      genres={anime?.genres || []}
      episode={episodeNum}
      isAnimeMovie={anime?.format === "MOVIE"}
      totalAnimeEpisodes={anime?.availableEpisodes || Math.max(episodeNum, 12)}
      relations={anime?.relations || []}
      recommendations={anime?.recommendations || []}
      studio={anime?.studio || null}
    />
  );
}
