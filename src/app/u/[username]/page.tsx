import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Award, Flame, Sparkles, User as UserIcon } from "lucide-react";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { users } from "@/db/schema";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  ACHIEVEMENT_BADGES,
  getBadgeById,
  getTierProgress,
} from "@/lib/gamification";

interface Props {
  params: Promise<{ username: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { username } = await params;
  const db = getDb();
  if (!db) {
    return { title: `@${username} — XarrStreams Profile` };
  }
  const rows = await db
    .select({ name: users.name, bio: users.bio, isPublic: users.isPublic })
    .from(users)
    .where(eq(users.username, username.toLowerCase()))
    .limit(1);

  if (rows.length === 0 || !rows[0].isPublic) {
    return { title: "Profile Not Found" };
  }

  return {
    title: `${rows[0].name || `@${username}`} — XarrStreams Profile`,
    description:
      rows[0].bio || `Watch XP, Cinema Tier, and badges for @${username}.`,
  };
}

export default async function PublicProfilePage({ params }: Props) {
  const { username } = await params;
  const db = getDb();
  if (!db) {
    notFound();
  }

  const rows = await db
    .select()
    .from(users)
    .where(eq(users.username, username.toLowerCase()))
    .limit(1);

  if (rows.length === 0 || !rows[0].isPublic) {
    notFound();
  }

  const profile = rows[0];
  const displayName = profile.name || `@${username}`;
  const progress = getTierProgress(profile.xp);
  const equipped = getBadgeById(profile.equippedBadge);
  const unlockedSet = new Set(profile.unlockedBadges || []);
  const unlockedList = ACHIEVEMENT_BADGES.filter((b) => unlockedSet.has(b.id));

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 pb-24 pt-24 sm:px-8">
      <section className="rounded-3xl border border-white/[0.08] bg-[#121215] p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div className="flex items-center gap-5">
            <div
              className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-[#09090B]"
              style={{ boxShadow: `0 0 0 3px ${progress.tier.color}` }}
            >
              {profile.image ? (
                <img
                  src={profile.image}
                  alt={displayName}
                  className="h-full w-full rounded-full object-cover"
                />
              ) : (
                <UserIcon className="h-8 w-8 text-[#A1A1AA]" />
              )}
            </div>

            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge
                  style={{
                    borderColor: progress.tier.color,
                    color: progress.tier.color,
                  }}
                >
                  Level {progress.level} · {progress.tier.name}
                </Badge>

                {equipped && (
                  <Badge variant="warm">
                    <Sparkles className="mr-1 h-3 w-3" aria-hidden="true" />
                    {equipped.nameId}
                  </Badge>
                )}
              </div>

              <h1 className="font-display text-2xl font-bold tracking-tight text-[#FAFAFA] sm:text-3xl">
                {displayName}
              </h1>

              <p className="text-xs text-[#A1A1AA]">
                @{profile.username}
                {profile.bio ? ` · ${profile.bio}` : ""}
              </p>
            </div>
          </div>

          <Button asChild size="sm" variant="secondary">
            <Link href="/profile" prefetch={false}>
              Profil Saya
            </Link>
          </Button>
        </div>

        <div className="mt-6 space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-[#FAFAFA] tabular-nums">
              {profile.xp.toLocaleString()} XP
            </span>
            <span className="inline-flex items-center gap-1.5 text-[#FAFAFA] tabular-nums">
              <Flame className="h-4 w-4 text-[#FB923C]" aria-hidden="true" />
              {profile.streakDays}d Streak
            </span>
          </div>

          <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#1E1E24]">
            <div
              className="h-full rounded-full"
              style={{
                width: `${progress.progressPct}%`,
                backgroundColor: progress.tier.color,
              }}
            />
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="font-display text-lg font-semibold text-[#FAFAFA]">
          Badges ({unlockedList.length}/{ACHIEVEMENT_BADGES.length})
        </h2>

        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {unlockedList.map((badge) => (
            <div
              key={badge.id}
              className="flex items-start gap-3.5 rounded-2xl border border-white/[0.08] bg-[#121215] p-4"
            >
              <div
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-[#09090B]"
                style={{ color: badge.accent }}
              >
                <Award className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-semibold text-[#FAFAFA]">
                  {badge.nameId}
                </p>
                <p className="text-xs text-[#A1A1AA]">{badge.descId}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
