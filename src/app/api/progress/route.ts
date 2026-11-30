import { NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { continueWatching, users } from "@/db/schema";

const progressSchema = z.object({
  userId: z.string().min(1).max(120).default("guest"),
  mediaKey: z.string().min(3).max(80),
  mediaId: z.number().int().positive(),
  mediaType: z.enum(["movie", "tv", "anime"]),
  title: z.string().min(1).max(300),
  backdropPath: z.string().nullable().optional(),
  season: z.number().int().positive().optional(),
  episode: z.number().int().positive().optional(),
  currentTime: z.number().min(0),
  duration: z.number().min(0),
});

export async function GET(request: Request) {
  const db = getDb();
  if (!db) {
    return NextResponse.json({ synced: false, items: [] });
  }

  const { searchParams } = new URL(request.url);
  const userId = (searchParams.get("userId") || "guest").slice(0, 120);

  const rows = await db
    .select()
    .from(continueWatching)
    .where(eq(continueWatching.userId, userId))
    .orderBy(desc(continueWatching.updatedAt))
    .limit(30);

  return NextResponse.json({ synced: true, items: rows });
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = progressSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid progress payload", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const db = getDb();
  if (!db) {
    return NextResponse.json({ synced: false, ok: true });
  }

  const d = parsed.data;
  await db
    .insert(users)
    .values({
      id: d.userId,
      email: `${d.userId}@guest.xarrstreams.local`,
      name: d.userId === "guest" ? "Guest Viewer" : d.userId,
      isPublic: false,
    })
    .onConflictDoNothing();

  await db
    .insert(continueWatching)
    .values({
      id: `${d.userId}:${d.mediaKey}`,
      userId: d.userId,
      mediaKey: d.mediaKey,
      mediaId: d.mediaId,
      mediaType: d.mediaType,
      title: d.title,
      backdropPath: d.backdropPath ?? null,
      season: d.season ?? null,
      episode: d.episode ?? null,
      currentTime: d.currentTime,
      duration: d.duration,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: [continueWatching.userId, continueWatching.mediaKey],
      set: {
        title: d.title,
        backdropPath: d.backdropPath ?? null,
        season: d.season ?? null,
        episode: d.episode ?? null,
        currentTime: d.currentTime,
        duration: d.duration,
        updatedAt: new Date(),
      },
    });

  return NextResponse.json({ synced: true, ok: true });
}

const deleteProgressSchema = z.object({
  userId: z.string().min(1).max(120).default("guest"),
  mediaKey: z.string().min(3).max(80).optional(),
  clearAll: z.boolean().optional(),
});

export async function DELETE(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = deleteProgressSchema.safeParse(body);
  if (
    !parsed.success ||
    (!parsed.data.clearAll && !parsed.data.mediaKey)
  ) {
    return NextResponse.json(
      { error: "Invalid delete progress payload" },
      { status: 400 }
    );
  }

  const db = getDb();
  if (!db) {
    return NextResponse.json({ synced: false, ok: true });
  }

  const { userId, mediaKey, clearAll } = parsed.data;
  if (clearAll) {
    await db
      .delete(continueWatching)
      .where(eq(continueWatching.userId, userId));
  } else if (mediaKey) {
    await db
      .delete(continueWatching)
      .where(
        and(
          eq(continueWatching.userId, userId),
          eq(continueWatching.mediaKey, mediaKey)
        )
      );
  }

  return NextResponse.json({ synced: true, ok: true });
}
