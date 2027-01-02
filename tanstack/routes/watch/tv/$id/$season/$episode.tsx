import { createFileRoute } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { setResponseHeaders } from "@tanstack/react-start/server";
import { z } from "zod";
import WatchLoading from "@/components/player/WatchLoading";
import { WatchPageClient } from "@/components/player/WatchPageClient";
import { getTvDetail, getTvSeasonDetail } from "@/lib/tmdb";
import { cacheHeaders, pageHead } from "../../../../../page";

const getEpisode = createServerFn({ method: "GET" })
  .validator(z.object({ tvId: z.number(), seasonNum: z.number() }))
  .handler(async ({ data: { tvId, seasonNum } }) => {
    const [tv, episodes] = await Promise.all([
      getTvDetail(tvId),
      getTvSeasonDetail(tvId, seasonNum),
    ]);
    setResponseHeaders(
      new Headers(cacheHeaders(43200, Boolean(tv) && episodes.length > 0))
    );
    return { tv, episodes };
  });

const parse = (params: { id: string; season: string; episode: string }) => ({
  tvId: Number(params.id) || 1399,
  seasonNum: Math.max(1, Number(params.season) || 1),
  episodeNum: Math.max(1, Number(params.episode) || 1),
});

export const Route = createFileRoute("/watch/tv/$id/$season/$episode")({
  loader: ({ params }) => {
    const { tvId, seasonNum } = parse(params);
    return getEpisode({ data: { tvId, seasonNum } });
  },
  head: ({ loaderData, params: { id, season, episode } }) => {
    const tv = loaderData?.tv;
    if (!tv) {
      return pageHead(
        `Series #${id} S${season}E${episode} — Watch & Download | XarrStreams`,
        "Watch and download TV series on XarrStreams."
      );
    }
    const description = tv.overview.slice(0, 160);
    return pageHead(
      `${tv.title} S${season}E${episode} — Watch & Download | XarrStreams`,
      description,
      {
        title: `${tv.title} S${season}E${episode} | XarrStreams`,
        description,
        image: tv.backdropUrl || tv.posterUrl || "/logo-full.jpg",
        width: 1280,
        height: 720,
        alt: tv.title,
        type: "video.episode",
      }
    );
  },
  pendingComponent: WatchLoading,
  component: WatchTvPage,
});

function WatchTvPage() {
  const { tvId, seasonNum, episodeNum } = parse(Route.useParams());
  const { tv, episodes } = Route.useLoaderData();

  return (
    <WatchPageClient
      mediaType="tv"
      id={tvId}
      title={tv?.title || `Series #${tvId}`}
      overview={tv?.overview || ""}
      posterUrl={tv?.posterUrl || null}
      backdropUrl={tv?.backdropUrl || null}
      logoUrl={tv?.logoUrl || null}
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
