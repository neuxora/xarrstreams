import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { users, xpEvents } from "@/db/schema";
import { isAdminEmail, randomToken, requireAdminFromRequest } from "@/lib/auth";
import { evaluateUnlockedBadges } from "@/lib/gamification";

const patchUserSchema = z.object({
  xpDelta: z.number().int().min(-50000).max(50000).optional(),
  role: z.enum(["user", "admin"]).optional(),
  isPublic: z.boolean().optional(),
  reason: z.string().trim().max(120).optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdminFromRequest(request);
  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = patchUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid user update payload", details: parsed.error.flatten() },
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

  const rows = await db
    .select()
    .from(users)
    .where(eq(users.id, id))
    .limit(1);

  if (rows.length === 0) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const target = rows[0];
  const d = parsed.data;

  if (d.role === "user" && isAdminEmail(target.email)) {
    return NextResponse.json(
      { error: "Cannot demote an ADMIN_EMAILS super-admin account" },
      { status: 400 }
    );
  }

  const delta = d.xpDelta ?? 0;
  const nextXp = Math.max(0, target.xp + delta);
  const nextRole = d.role ?? target.role;
  const nextPublic = d.isPublic ?? target.isPublic;
  const nextBadges =
    delta !== 0
      ? evaluateUnlockedBadges({
          xp: nextXp,
          streakDays: target.streakDays,
          watchedCount: nextXp > 0 ? 1 : 0,
          completedEpisodesCount: 0,
          animeCount: 0,
          diaryCount: 0,
          myListCount: 0,
          playlistCount: 0,
          distinctGenreCount: 0,
          hasAccount: !target.email.endsWith("@guest.xarrstreams.local"),
          existingBadges: target.unlockedBadges || [],
        })
      : target.unlockedBadges;

  await db
    .update(users)
    .set({
      xp: nextXp,
      role: nextRole,
      isPublic: nextPublic,
      unlockedBadges: nextBadges,
      updatedAt: new Date(),
    })
    .where(eq(users.id, target.id));

  if (delta !== 0) {
    await db.insert(xpEvents).values({
      id: `${target.id}:admin:${Date.now()}:${randomToken(4)}`,
      userId: target.id,
      eventType: "admin_adjust",
      amount: delta,
      label: d.reason || "Admin adjustment",
    });
  }

  return NextResponse.json({
    ok: true,
    user: {
      id: target.id,
      xp: nextXp,
      role: nextRole,
      isPublic: nextPublic,
    },
  });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdminFromRequest(request);
  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await context.params;
  if (id === admin.session.userId) {
    return NextResponse.json(
      { error: "Cannot delete your own active admin account" },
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

  const rows = await db
    .select()
    .from(users)
    .where(eq(users.id, id))
    .limit(1);

  if (rows.length === 0) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  if (isAdminEmail(rows[0].email)) {
    return NextResponse.json(
      { error: "Cannot delete an ADMIN_EMAILS super-admin account" },
      { status: 403 }
    );
  }

  await db.delete(users).where(eq(users.id, id));
  return NextResponse.json({ ok: true });
}
