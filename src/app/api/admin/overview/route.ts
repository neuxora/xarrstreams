import { NextResponse } from "next/server";
import { desc, ilike, or, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { continueWatching, myList, users, xpEvents } from "@/db/schema";
import {
  getAdminEmails,
  isAdminEmail,
  isGoogleAuthConfigured,
  requireAdminFromRequest,
} from "@/lib/auth";
import { getUtcDateString } from "@/lib/gamification";

export async function GET(request: Request) {
  const admin = await requireAdminFromRequest(request);
  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const db = getDb();
  const system = {
    dbConnected: Boolean(db),
    googleOauthConfigured: isGoogleAuthConfigured(),
    tmdbConfigured: Boolean(process.env.TMDB_API_KEY),
    adminEmailsCount: getAdminEmails().length,
    activeServers: [
      "XarrStreams 1",
      "XarrStreams 2",
      "XarrStreams 3",
      "XarrStreams 4",
    ],
  };

  if (!db) {
    return NextResponse.json({
      stats: {
        totalUsers: 0,
        activeToday: 0,
        totalXp: 0,
        totalMyListItems: 0,
        totalContinueWatching: 0,
        totalXpEvents: 0,
      },
      users: [],
      events: [],
      system,
    });
  }

  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") || "").trim().slice(0, 80);
  const today = getUtcDateString();

  const [
    userAggRows,
    activeTodayRows,
    myListCountRows,
    cwCountRows,
    xpEventCountRows,
    userRows,
    recentEventsRows,
  ] = await Promise.all([
    db
      .select({
        totalUsers: sql<number>`count(*)::int`,
        totalXp: sql<number>`coalesce(sum(${users.xp}), 0)::int`,
      })
      .from(users),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(users)
      .where(sql`${users.lastActiveDate} = ${today}`),
    db.select({ count: sql<number>`count(*)::int` }).from(myList),
    db.select({ count: sql<number>`count(*)::int` }).from(continueWatching),
    db.select({ count: sql<number>`count(*)::int` }).from(xpEvents),
    q
      ? db
          .select()
          .from(users)
          .where(
            or(
              ilike(users.name, `%${q}%`),
              ilike(users.email, `%${q}%`),
              ilike(users.username, `%${q}%`)
            )
          )
          .orderBy(desc(users.updatedAt))
          .limit(100)
      : db.select().from(users).orderBy(desc(users.updatedAt)).limit(100),
    db
      .select({
        id: xpEvents.id,
        userId: xpEvents.userId,
        eventType: xpEvents.eventType,
        amount: xpEvents.amount,
        label: xpEvents.label,
        createdAt: xpEvents.createdAt,
        userName: users.name,
        userEmail: users.email,
        userUsername: users.username,
      })
      .from(xpEvents)
      .leftJoin(users, sql`${xpEvents.userId} = ${users.id}`)
      .orderBy(desc(xpEvents.createdAt))
      .limit(25),
  ]);

  return NextResponse.json({
    stats: {
      totalUsers: userAggRows[0]?.totalUsers ?? 0,
      activeToday: activeTodayRows[0]?.count ?? 0,
      totalXp: userAggRows[0]?.totalXp ?? 0,
      totalMyListItems: myListCountRows[0]?.count ?? 0,
      totalContinueWatching: cwCountRows[0]?.count ?? 0,
      totalXpEvents: xpEventCountRows[0]?.count ?? 0,
    },
    users: userRows.map((u) => ({
      id: u.id,
      email: u.email,
      name: u.name,
      username: u.username,
      image: u.image,
      xp: u.xp,
      dailyXp: u.dailyXp,
      streakDays: u.streakDays,
      role: u.role,
      isSuperAdmin: isAdminEmail(u.email),
      isPublic: u.isPublic,
      equippedBorder: u.equippedBorder,
      unlockedBadgesCount: Array.isArray(u.unlockedBadges)
        ? u.unlockedBadges.length
        : 0,
      createdAt: u.createdAt.getTime(),
      updatedAt: u.updatedAt.getTime(),
    })),
    events: recentEventsRows.map((ev) => ({
      id: ev.id,
      userId: ev.userId,
      userName: ev.userName || ev.userUsername || ev.userEmail || ev.userId,
      eventType: ev.eventType,
      amount: ev.amount,
      label: ev.label,
      createdAt: ev.createdAt.getTime(),
    })),
    system,
  });
}
