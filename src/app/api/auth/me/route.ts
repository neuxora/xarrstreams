import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { users, xpEvents } from "@/db/schema";
import {
  getSessionFromRequest,
  isGoogleAuthConfigured,
  resolveIsAdmin,
} from "@/lib/auth";

export async function GET(request: Request) {
  const configured = isGoogleAuthConfigured();
  const session = await getSessionFromRequest(request);
  if (!session) {
    return NextResponse.json({
      authenticated: false,
      configured,
      user: null,
      events: [],
    });
  }

  const db = getDb();
  if (!db) {
    return NextResponse.json({
      authenticated: true,
      configured,
      user: {
        id: session.userId,
        email: session.email,
        name: session.email.split("@")[0],
        image: null,
        username: null,
        bio: "",
        xp: 0,
        dailyXp: 0,
        streakDays: 0,
        equippedBadge: "early-adopter",
        equippedBorder: null,
        unlockedBadges: ["early-adopter"],
        role: "user",
        isAdmin: resolveIsAdmin(session.email, "user"),
        isPublic: true,
      },
      events: [],
    });
  }

  const rows = await db
    .select()
    .from(users)
    .where(eq(users.id, session.userId))
    .limit(1);

  if (rows.length === 0) {
    return NextResponse.json({
      authenticated: false,
      configured,
      user: null,
      events: [],
    });
  }

  const user = rows[0];
  const recentEvents = await db
    .select()
    .from(xpEvents)
    .where(eq(xpEvents.userId, user.id))
    .orderBy(desc(xpEvents.createdAt))
    .limit(15);

  return NextResponse.json({
    authenticated: true,
    configured,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      image: user.image,
      username: user.username,
      bio: user.bio,
      xp: user.xp,
      dailyXp: user.dailyXp,
      streakDays: user.streakDays,
      equippedBadge: user.equippedBadge,
      equippedBorder: user.equippedBorder,
      unlockedBadges: user.unlockedBadges,
      role: user.role,
      isAdmin: resolveIsAdmin(user.email, user.role),
      isPublic: user.isPublic,
    },
    events: recentEvents.map((ev) => ({
      id: ev.id,
      eventType: ev.eventType,
      amount: ev.amount,
      label: ev.label,
      createdAt: ev.createdAt.getTime(),
    })),
  });
}
