import { createFileRoute } from "@tanstack/react-router";
import Link from "@/components/ui/link";
import { Button } from "@/components/ui/button";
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

function DmcaPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 pb-24 pt-24 sm:px-8">
      <h1 className="font-display text-3xl font-bold tracking-tight text-[#FAFAFA]">
        DMCA &amp; Content Disclaimer
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-[#A1A1AA]">
        XarrStreams operates strictly as a metadata index and discovery interface.
      </p>

      <div className="mt-8 space-y-6 rounded-2xl border border-white/[0.08] bg-[#121215] p-6 text-sm leading-relaxed text-[#A1A1AA]">
        <section className="space-y-2">
          <h2 className="font-display text-lg font-semibold text-[#FAFAFA]">
            1. Zero-Media-Hosting Policy
          </h2>
          <p>
            No video files, torrents, or media streams are hosted, uploaded,
            transcoded, or stored on XarrStreams servers. All playback embeds
            and download aggregators are rendered directly from external
            third-party services.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-lg font-semibold text-[#FAFAFA]">
            2. Metadata Attribution
          </h2>
          <p>
            Film and television metadata, posters, backdrops, and logos are
            sourced from The Movie Database (TMDB). Anime metadata, airing
            schedules, and relation trees are sourced from AniList.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-lg font-semibold text-[#FAFAFA]">
            3. Takedown Requests
          </h2>
          <p>
            Because XarrStreams does not store media files, copyright holders
            seeking content removal should submit takedown notices directly to
            the respective third-party video host or aggregator.
          </p>
        </section>
      </div>

      <div className="mt-8">
        <Button asChild variant="secondary">
          <Link href="/">Back to Home</Link>
        </Button>
      </div>
    </div>
  );
}
