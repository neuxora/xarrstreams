import { createFileRoute } from "@tanstack/react-router";
import { ProfileClient } from "@/components/profile/ProfileClient";
import { cacheHeaders, pageHead } from "../page";

export const Route = createFileRoute("/profile")({
  headers: () => cacheHeaders(86400),
  head: () =>
    pageHead(
      "Profile & Cinema Rank | XarrStreams",
      "View your XarrStreams Watch XP, Cinema Tier, Daily Streak, and unlockable Achievement Badges."
    ),
  component: ProfileClient,
});
