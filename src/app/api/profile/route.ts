import { NextResponse } from "next/server";
import { and, eq, ne } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { users } from "@/db/schema";
import { getSessionFromRequest, resolveIsAdmin } from "@/lib/auth";
import { getBorderById, isBorderUnlocked } from "@/lib/gamification";

const updateProfileSchema = z.object({
  name: z.string().trim().min(1).max(60).optional(),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9_-]{3,24}$/, "Username must be 3-24 lowercase letters, numbers, - or _")
    .optional(),
  bio: z.string().trim().max(180).optional(),
  equippedBadge: z.string().max(50).nullable().optional(),
  equippedBorder: z.string().max(50).nullable().optional(),
  isPublic: z.boolean().optional(),
});

export async function PATCH(request: Request) {
  const session = await getSessionFromRequest(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = updateProfileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid profile payload", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const db = getDb();
  if (!db) {
    return NextResponse.json(
      { error: "Database is unavailable" },
      { status: 503 }
    );
  }

  const currentRows = await db
    .select()
    .from(users)
    .where(eq(users.id, session.userId))
    .limit(1);

  if (currentRows.length === 0) {
    return NextResponse.json({ error: "Profile not found" }, { status: 404 });
  }
  const current = currentRows[0];
  const d = parsed.data;

  if (d.username && d.username !== current.username) {
    const clash = await db
      .select({ id: users.id })
      .from(users)
      .where(
        and(eq(users.username, d.username), ne(users.id, session.userId))
      )
      .limit(1);
    if (clash.length > 0) {
      return NextResponse.json(
        { error: "Username is already taken" },
        { status: 409 }
      );
    }
  }

  let nextEquipped = current.equippedBadge;
  if (d.equippedBadge !== undefined) {
    if (d.equippedBadge === null) {
      nextEquipped = null;
    } else if (current.unlockedBadges.includes(d.equippedBadge)) {
      nextEquipped = d.equippedBadge;
    } else {
      return NextResponse.json(
        { error: "Badge is not unlocked yet" },
        { status: 400 }
      );
    }
  }

  let nextEquippedBorder = current.equippedBorder;
  if (d.equippedBorder !== undefined) {
    if (d.equippedBorder === null) {
      nextEquippedBorder = null;
    } else {
      const border = getBorderById(d.equippedBorder);
      if (
        border &&
        isBorderUnlocked(border, {
          xp: current.xp,
          unlockedBadges: current.unlockedBadges,
          isAdmin: resolveIsAdmin(current.email, current.role),
        })
      ) {
        nextEquippedBorder = border.id;
      } else {
        return NextResponse.json(
          { error: "Avatar border is not unlocked yet" },
          { status: 400 }
        );
      }
    }
  }

  await db
    .update(users)
    .set({
      name: d.name ?? current.name,
      username: d.username ?? current.username,
      bio: d.bio ?? current.bio,
      equippedBadge: nextEquipped,
      equippedBorder: nextEquippedBorder,
      isPublic: d.isPublic ?? current.isPublic,
      updatedAt: new Date(),
    })
    .where(eq(users.id, session.userId));

  return NextResponse.json({
    ok: true,
    user: {
      name: d.name ?? current.name,
      username: d.username ?? current.username,
      bio: d.bio ?? current.bio,
      equippedBadge: nextEquipped,
      equippedBorder: nextEquippedBorder,
      isPublic: d.isPublic ?? current.isPublic,
    },
  });
}

const syncGuestSchema = z.object({
  xp: z.number().int().min(0).max(100000).default(0),
  streakDays: z.number().int().min(0).max(3650).default(0),
  unlockedBadges: z.array(z.string().max(50)).max(20).default([]),
});

export async function POST(request: Request) {
  const session = await getSessionFromRequest(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = syncGuestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid sync payload" }, { status: 400 });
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
    return NextResponse.json({ error: "Profile not found" }, { status: 404 });
  }

  const current = rows[0];
  const mergedBadges = Array.from(
    new Set([
      ...(current.unlockedBadges || []),
      ...parsed.data.unlockedBadges,
      "early-adopter",
    ])
  );
  const nextXp =
    current.xp === 0 && parsed.data.xp > 0 ? parsed.data.xp : current.xp;
  const nextStreak = Math.max(current.streakDays, parsed.data.streakDays);

  await db
    .update(users)
    .set({
      xp: nextXp,
      streakDays: nextStreak,
      unlockedBadges: mergedBadges,
      updatedAt: new Date(),
    })
    .where(eq(users.id, session.userId));

  return NextResponse.json({
    synced: true,
    xp: nextXp,
    streakDays: nextStreak,
    unlockedBadges: mergedBadges,
  });
}
