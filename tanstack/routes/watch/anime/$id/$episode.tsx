import * as React from "react";
import { createFileRoute, useRouter } from "@tanstack/react-router";
import WatchLoading from "@/components/player/WatchLoading";
import { WatchPageClient } from "@/components/player/WatchPageClient";
import { getAnimeDetail } from "@/lib/anilist";
import { cacheHeaders, pageHead } from "../../../../page";

export const Route = createFileRoute("/watch/anime/$id/$episode")({
  // AniList memblokir Cloudflare Workers (403), jadi hanya browser yang mengambil datanya.
  loader: ({ params }) =>
    typeof window === "undefined" ? null : getAnimeDetail(Number(params.id) || 16498),
  headers: () => cacheHeaders(43200),
  head: ({ loaderData: anime, params: { id, episode } }) => {
    if (!anime) {
      return pageHead(
        `Anime #${id} Episode ${episode} — Watch & Download | XarrStreams`,
        "Watch and download anime with SUB & DUB on XarrStreams."
      );
    }
    const description = anime.overview.slice(0, 160);
    return pageHead(
      `${anime.title} Ep ${episode} — Watch & Download | XarrStreams`,
      description,
      {
        title: `${anime.title} Episode ${episode} | XarrStreams`,
        description,
        image: anime.backdropUrl || anime.posterUrl || "/logo-full.jpg",
        width: 1280,
        height: 720,
        alt: anime.title,
        type: "video.episode",
      }
    );
  },
  pendingComponent: WatchLoading,
  component: WatchAnimePage,
});

function WatchAnimePage() {
  const { id, episode } = Route.useParams();
  const animeId = Number(id) || 16498;
  const episodeNum = Math.max(1, Number(episode) || 1);
  const anime = Route.useLoaderData();
  const router = useRouter();
  const missing = !anime;
  const [retried, setRetried] = React.useState(false);

  // Kunjungan langsung: loader dijalankan ulang di browser, sehingga judul dan meta ikut terisi.
  React.useEffect(() => {
    if (missing) void router.invalidate({ sync: true }).finally(() => setRetried(true));
  }, [missing, router]);

  return (
    <WatchPageClient
      mediaType="anime"
      id={animeId}
      malId={anime?.idMal ?? null}
      // Tanpa "#": format "Anime #id" memicu WatchPageClient mengambil data yang sama sekali lagi.
      title={anime?.title || `Anime ${animeId}`}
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
      metadataPending={missing && !retried}
    />
  );
}
