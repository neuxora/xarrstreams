import { NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { watchDiary } from "@/db/schema";
import { getSessionFromRequest } from "@/lib/auth";

const diaryEntrySchema = z.object({
  key: z.string().min(3).max(80),
  id: z.number().int().positive(),
  mediaType: z.enum(["movie", "tv", "anime"]),
  title: z.string().min(1).max(300),
  posterPath: z.string().nullable().default(null),
  year: z.string().max(10).default(""),
  rating: z.number().int().min(1).max(5),
  note: z.string().max(280).default(""),
  watchedAt: z.number().int().positive().optional(),
  updatedAt: z.number().int().positive().optional(),
});

const postSchema = z.union([
  z.object({ entry: diaryEntrySchema }),
  z.object({ entries: z.array(diaryEntrySchema).max(200) }),
]);

const deleteSchema = z.object({
  mediaKey: z.string().min(3).max(80),
});

export async function GET(request: Request) {
  const session = await getSessionFromRequest(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = getDb();
  if (!db) {
    return NextResponse.json({ synced: false, entries: [] });
  }

  const rows = await db
    .select()
    .from(watchDiary)
    .where(eq(watchDiary.userId, session.userId))
    .orderBy(desc(watchDiary.updatedAt))
    .limit(200);

  return NextResponse.json({
    synced: true,
    entries: rows.map((r) => ({
      key: r.mediaKey,
      id: r.mediaId,
      mediaType: r.mediaType,
      title: r.title,
      posterPath: r.posterPath,
      year: r.year,
      rating: r.rating,
      note: r.note,
      watchedAt: r.watchedAt.getTime(),
      updatedAt: r.updatedAt.getTime(),
    })),
  });
}

export async function POST(request: Request) {
  const session = await getSessionFromRequest(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = postSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid watch diary payload", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const db = getDb();
  if (!db) {
    return NextResponse.json({ synced: false, ok: true });
  }

  const list = "entries" in parsed.data ? parsed.data.entries : [parsed.data.entry];

  for (const item of list) {
    const watchedDate = item.watchedAt ? new Date(item.watchedAt) : new Date();
    const updatedDate = item.updatedAt ? new Date(item.updatedAt) : new Date();

    await db
      .insert(watchDiary)
      .values({
        id: `${session.userId}:${item.key}`,
        userId: session.userId,
        mediaKey: item.key,
        mediaId: item.id,
        mediaType: item.mediaType,
        title: item.title,
        posterPath: item.posterPath,
        year: item.year,
        rating: item.rating,
        note: item.note,
        watchedAt: watchedDate,
        updatedAt: updatedDate,
      })
      .onConflictDoUpdate({
        target: [watchDiary.userId, watchDiary.mediaKey],
        set: {
          title: item.title,
          posterPath: item.posterPath,
          year: item.year,
          rating: item.rating,
          note: item.note,
          updatedAt: updatedDate,
        },
      });
  }

  return NextResponse.json({ synced: true, count: list.length });
}

export async function DELETE(request: Request) {
  const session = await getSessionFromRequest(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = deleteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid delete payload", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const db = getDb();
  if (!db) {
    return NextResponse.json({ synced: false, ok: true });
  }

  await db
    .delete(watchDiary)
    .where(
      and(
        eq(watchDiary.userId, session.userId),
        eq(watchDiary.mediaKey, parsed.data.mediaKey)
      )
    );

  return NextResponse.json({ synced: true, ok: true });
}
