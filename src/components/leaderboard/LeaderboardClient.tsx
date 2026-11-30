"use client";

import * as React from "react";
import Link from "next/link";
import { Crown, Flame, Medal, Trophy, Zap } from "lucide-react";
import { AvatarWithBorder } from "@/components/profile/AvatarWithBorder";
import { useI18n } from "@/components/layout/LanguageProvider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  getBadgeById,
  getBadgeName,
  getTierProgress,
} from "@/lib/gamification";
import { cn } from "@/lib/utils";

type SortMode = "xp" | "streak";

interface LeaderboardEntry {
  rank: number;
  id: string;
  name: string;
  username: string | null;
  image: string | null;
  xp: number;
  streakDays: number;
  equippedBadge: string | null;
  equippedBorder: string | null;
  unlockedBadgesCount: number;
}

export function LeaderboardClient() {
  const { locale } = useI18n();
  const [sort, setSort] = React.useState<SortMode>("xp");
  const [entries, setEntries] = React.useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [configured, setConfigured] = React.useState(true);

  React.useEffect(() => {
    let active = true;
    setLoading(true);
    fetch(`/api/leaderboard?sort=${sort}&limit=25`, { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) throw new Error("Failed");
        return (await res.json()) as {
          configured?: boolean;
          entries?: LeaderboardEntry[];
        };
      })
      .then((data) => {
        if (!active) return;
        setConfigured(data.configured ?? true);
        setEntries(Array.isArray(data.entries) ? data.entries : []);
      })
      .catch(() => {
        if (active) setEntries([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [sort]);

  const podium = entries.slice(0, 3);
  const rest = entries.slice(3);

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 pb-24 pt-24 sm:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[#FACC15]">
            <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {locale === "id" ? "Komunitas XarrStreams" : "XarrStreams Community"}
            </span>
          </div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#FAFAFA] sm:text-4xl">
            {locale === "id" ? "Papan Peringkat Penonton" : "Viewer Leaderboard"}
          </h1>
          <p className="text-sm text-[#A1A1AA]">
            {locale === "id"
              ? "Peringkat penonton publik berdasarkan total XP menonton dan streak harian."
              : "Top public profiles ranked by Watch XP and active daily viewing streak."}
          </p>
        </div>

        <Tabs value={sort} onValueChange={(v) => setSort(v as SortMode)}>
          <TabsList>
            <TabsTrigger value="xp" className="gap-1.5">
              <Zap className="h-3.5 w-3.5 text-[#FACC15]" aria-hidden="true" />
              {locale === "id" ? "XP Tertinggi" : "Top XP"}
            </TabsTrigger>
            <TabsTrigger value="streak" className="gap-1.5">
              <Flame className="h-3.5 w-3.5 text-[#FB923C]" aria-hidden="true" />
              {locale === "id" ? "Streak Terpanjang" : "Top Streak"}
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {loading ? (
        <div className="space-y-4">
          <div className="grid gap-4 md:grid-cols-3">
            {Array.from({ length: 3 }).map((_, idx) => (
              <div
                key={idx}
                className="h-52 animate-pulse rounded-3xl border border-white/[0.08] bg-[#121215]"
              />
            ))}
          </div>
          <div className="space-y-2.5">
            {Array.from({ length: 5 }).map((_, idx) => (
              <div
                key={idx}
                className="h-16 animate-pulse rounded-2xl border border-white/[0.08] bg-[#121215]"
              />
            ))}
          </div>
        </div>
      ) : entries.length === 0 ? (
        <div className="rounded-3xl border border-white/[0.08] bg-[#121215] p-8 text-center">
          <p className="font-display text-lg font-semibold text-[#FAFAFA]">
            {!configured
              ? locale === "id"
                ? "Database Leaderboard Belum Terhubung"
                : "Leaderboard Database Not Connected"
              : locale === "id"
                ? "Belum Ada Profil Publik di Peringkat"
                : "No Public Profiles Ranked Yet"}
          </p>
          <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-[#A1A1AA]">
            {locale === "id"
              ? "Masuk dengan Google dan aktifkan profil publik di halaman Profil untuk masuk ke papan peringkat."
              : "Sign in with Google and enable your public profile to appear on the community leaderboard."}
          </p>
          <Button asChild size="sm" className="mt-5">
            <Link href="/profile" prefetch={false}>
              {locale === "id" ? "Buka Profil Saya" : "Open My Profile"}
            </Link>
          </Button>
        </div>
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-3">
            {podium.map((entry) => {
              const tier = getTierProgress(entry.xp);
              const titleObj = getBadgeById(entry.equippedBadge);
              const isFirst = entry.rank === 1;
              const rankColor =
                entry.rank === 1
                  ? "#FACC15"
                  : entry.rank === 2
                    ? "#CBD5E1"
                    : "#CD7F32";

              const cardInner = (
                <div
                  className={cn(
                    "relative flex h-full flex-col items-center rounded-3xl border bg-[#121215] p-6 text-center transition-colors",
                    isFirst
                      ? "border-[#FACC15]/40 bg-gradient-to-b from-[#FACC15]/10 to-[#121215]"
                      : "border-white/[0.08] hover:border-white/20"
                  )}
                >
                  <div
                    className="mb-3 inline-flex items-center gap-1 rounded-full border border-white/10 bg-[#09090B] px-3 py-1 text-xs font-bold tabular-nums"
                    style={{ color: rankColor }}
                  >
                    {isFirst ? (
                      <Crown className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <Medal className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>#{entry.rank}</span>
                  </div>

                  <AvatarWithBorder
                    src={entry.image}
                    alt={entry.name}
                    fallbackInitial={entry.name}
                    tierColor={tier.tier.color}
                    borderId={entry.equippedBorder}
                    size="lg"
                  />

                  <h2 className="mt-4 max-w-full truncate font-display text-lg font-bold text-[#FAFAFA]">
                    {entry.name}
                  </h2>
                  {entry.username && (
                    <p className="text-xs text-[#A1A1AA]">@{entry.username}</p>
                  )}

                  <div className="mt-3 flex flex-wrap justify-center gap-1.5">
                    <Badge
                      style={{
                        borderColor: tier.tier.color,
                        color: tier.tier.color,
                      }}
                    >
                      Lv.{tier.level} · {tier.tier.name}
                    </Badge>
                    {titleObj && (
                      <Badge variant="warm">{getBadgeName(titleObj, locale)}</Badge>
                    )}
                  </div>

                  <div className="mt-4 flex items-center gap-4 text-xs tabular-nums">
                    <span className="font-semibold text-[#FAFAFA]">
                      {entry.xp.toLocaleString()} XP
                    </span>
                    <span className="text-[#FB923C]">{entry.streakDays}d streak</span>
                  </div>
                </div>
              );

              return entry.username ? (
                <Link
                  key={entry.id}
                  href={`/u/${entry.username}`}
                  prefetch={false}
                  className="block rounded-3xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF]"
                >
                  {cardInner}
                </Link>
              ) : (
                <div key={entry.id}>{cardInner}</div>
              );
            })}
          </div>

          {rest.length > 0 && (
            <section className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#121215]">
              <ul className="divide-y divide-white/[0.06]">
                {rest.map((entry) => {
                  const tier = getTierProgress(entry.xp);
                  const titleObj = getBadgeById(entry.equippedBadge);

                  const rowInner = (
                    <div className="flex items-center justify-between gap-4 px-4 py-3.5 transition-colors hover:bg-white/[0.03] sm:px-6">
                      <div className="flex min-w-0 items-center gap-3.5">
                        <span className="w-7 shrink-0 text-center font-display text-sm font-bold text-[#A1A1AA] tabular-nums">
                          #{entry.rank}
                        </span>
                        <AvatarWithBorder
                          src={entry.image}
                          alt={entry.name}
                          fallbackInitial={entry.name}
                          tierColor={tier.tier.color}
                          borderId={entry.equippedBorder}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="truncate text-sm font-semibold text-[#FAFAFA]">
                              {entry.name}
                            </span>
                            {titleObj && (
                              <Badge variant="muted" className="text-[10px]">
                                {getBadgeName(titleObj, locale)}
                              </Badge>
                            )}
                          </div>
                          <p className="truncate text-xs text-[#A1A1AA]">
                            {entry.username ? `@${entry.username} · ` : ""}
                            Lv.{tier.level} {tier.tier.name}
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-4 text-right text-xs tabular-nums">
                        <span className="hidden text-[#FB923C] sm:inline">
                          {entry.streakDays}d
                        </span>
                        <span className="font-semibold text-[#FAFAFA]">
                          {entry.xp.toLocaleString()} XP
                        </span>
                      </div>
                    </div>
                  );

                  return (
                    <li key={entry.id}>
                      {entry.username ? (
                        <Link
                          href={`/u/${entry.username}`}
                          prefetch={false}
                          className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF]"
                        >
                          {rowInner}
                        </Link>
                      ) : (
                        rowInner
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}
