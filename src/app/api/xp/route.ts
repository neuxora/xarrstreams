import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { users, xpEvents } from "@/db/schema";
import { getSessionFromRequest, randomToken } from "@/lib/auth";
import {
  computeStreakUpdate,
  evaluateUnlockedBadges,
  getUtcDateString,
  XP_RULES,
} from "@/lib/gamification";

const awardXpSchema = z.object({
  eventType: z.enum([
    "watch_tick",
    "episode_complete",
    "movie_complete",
    "diary_entry",
  ]),
  label: z.string().trim().max(160).default(""),
  clientBadges: z.array(z.string().max(50)).max(20).optional(),
});

export async function POST(request: Request) {
  const session = await getSessionFromRequest(request);
  if (!session) {
    return NextResponse.json({ synced: false, ok: true });
  }

  const body = await request.json().catch(() => null);
  const parsed = awardXpSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid XP event payload" },
      { status: 400 }
    );
  }

  const db = getDb();
  if (!db) {
    return NextResponse.json({ synced: false, ok: true });
  }

  const rows = await db
    .select()
    .from(users)
    .where(eq(users.id, session.userId))
    .limit(1);

  if (rows.length === 0) {
    return NextResponse.json({ synced: false, ok: true });
  }

  const user = rows[0];
  const today = getUtcDateString();
  const baseDailyXp = user.dailyXpDate === today ? user.dailyXp : 0;

  let baseAmount = 0;
  if (parsed.data.eventType === "watch_tick") {
    const remaining = Math.max(0, XP_RULES.DAILY_WATCH_CAP - baseDailyXp);
    baseAmount = Math.min(XP_RULES.WATCH_TICK, remaining);
  } else if (parsed.data.eventType === "episode_complete") {
    baseAmount = XP_RULES.EPISODE_COMPLETE;
  } else if (parsed.data.eventType === "movie_complete") {
    baseAmount = XP_RULES.MOVIE_COMPLETE;
  } else if (parsed.data.eventType === "diary_entry") {
    baseAmount = XP_RULES.DIARY_ENTRY;
  }

  const streak = computeStreakUpdate(
    user.lastActiveDate,
    user.streakDays,
    today
  );
  const streakBonus = streak.isNewDay ? XP_RULES.DAILY_STREAK_BONUS : 0;
  const totalAdded = baseAmount + streakBonus;
  const nextXp = user.xp + totalAdded;
  const nextDailyXp =
    parsed.data.eventType === "watch_tick"
      ? baseDailyXp + baseAmount
      : baseDailyXp;

  const mergedBadges = evaluateUnlockedBadges({
    xp: nextXp,
    streakDays: streak.streakDays,
    watchedCount: 1,
    completedEpisodesCount:
      parsed.data.eventType === "episode_complete" ||
      parsed.data.eventType === "movie_complete"
        ? 1
        : 0,
    animeCount: 0,
    diaryCount: parsed.data.eventType === "diary_entry" ? 1 : 0,
    myListCount: 0,
    playlistCount: 0,
    distinctGenreCount: 0,
    hourOfDay: new Date().getHours(),
    hasAccount: true,
    existingBadges: Array.from(
      new Set([
        ...(user.unlockedBadges || []),
        ...(parsed.data.clientBadges || []),
      ])
    ),
  });

  await db
    .update(users)
    .set({
      xp: nextXp,
      dailyXp: nextDailyXp,
      dailyXpDate: today,
      streakDays: streak.streakDays,
      lastActiveDate: today,
      unlockedBadges: mergedBadges,
      updatedAt: new Date(),
    })
    .where(eq(users.id, user.id));

  if (baseAmount > 0) {
    await db.insert(xpEvents).values({
      id: `${user.id}:${Date.now()}:${randomToken(4)}`,
      userId: user.id,
      eventType: parsed.data.eventType,
      amount: baseAmount,
      label: parsed.data.label,
    });
  }

  if (streakBonus > 0) {
    await db.insert(xpEvents).values({
      id: `${user.id}:streak:${today}:${randomToken(3)}`,
      userId: user.id,
      eventType: "streak_bonus",
      amount: streakBonus,
      label: `Day ${streak.streakDays} Streak`,
    });
  }

  return NextResponse.json({
    synced: true,
    xp: nextXp,
    dailyXp: nextDailyXp,
    streakDays: streak.streakDays,
    awarded: baseAmount,
    streakBonus,
    unlockedBadges: mergedBadges,
  });
}
