import type { Metadata } from "next";
import { ProfileClient } from "@/components/profile/ProfileClient";

export const metadata: Metadata = {
  title: "Profile & Cinema Rank",
  description:
    "View your XarrStreams Watch XP, Cinema Tier, Daily Streak, and unlockable Achievement Badges.",
};

export default function ProfilePage() {
  return <ProfileClient />;
}
