import type { Metadata } from "next";
import { LeaderboardClient } from "@/components/leaderboard/LeaderboardClient";

export const metadata: Metadata = {
  title: "Leaderboard",
  description:
    "Top XarrStreams viewers ranked by Watch XP and daily viewing streak.",
};

export default function LeaderboardPage() {
  return <LeaderboardClient />;
}
