import * as React from "react";
import type { Metadata } from "next";
import { ProfileClient } from "@/components/profile/ProfileClient";

export const metadata: Metadata = {
  title: "Profile & Cinema Rank",
  description:
    "View your XarrStreams Watch XP, Cinema Tier, Daily Streak, and unlockable Achievement Badges.",
};

export default function ProfilePage() {
  return (
    <React.Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 pb-24 pt-24 sm:px-8">
          <div className="h-44 rounded-3xl border border-white/[0.08] bg-[#121215]" />
        </div>
      }
    >
      <ProfileClient />
    </React.Suspense>
  );
}
