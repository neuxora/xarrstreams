import type { Metadata } from "next";
import { CalendarDays } from "lucide-react";
import { UpcomingCalendarClient } from "@/components/upcoming/UpcomingCalendarClient";
import { getUpcomingMovies, getUpcomingTv } from "@/lib/tmdb";
import { shortenPageCache } from "@/lib/short-cache";

export const revalidate = 43200;

export const metadata: Metadata = {
  title: "Release Calendar — Upcoming Movies & Series",
  description:
    "Track upcoming theatrical movies and returning TV series with release countdowns, trailers, and My List reminders on XarrStreams.",
};

export default async function UpcomingPage() {
  const [movies, tvShows] = await Promise.all([
    getUpcomingMovies(1),
    getUpcomingTv(1),
  ]);
  if (movies.length === 0 || tvShows.length === 0) await shortenPageCache();

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 pb-24 pt-24 sm:px-8">
      <div className="space-y-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-[#121215] px-3 py-1 text-xs font-medium text-[#F7F4EF]">
          <CalendarDays className="h-3.5 w-3.5 text-[#E11D48]" />
          Live TMDB Schedule
        </span>
        <h1 className="font-display text-3xl font-bold tracking-tight text-[#FAFAFA] sm:text-4xl">
          Release Calendar
        </h1>
        <p className="max-w-2xl text-sm text-[#A1A1AA]">
          Count down upcoming movie premieres and active TV seasons, preview
          trailers, and save reminders to your watch queue.
        </p>
      </div>

      <UpcomingCalendarClient movies={movies} tvShows={tvShows} />
    </div>
  );
}
