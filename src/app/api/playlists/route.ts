import { NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { customPlaylists } from "@/db/schema";
import { getSessionFromRequest } from "@/lib/auth";

const playlistItemSchema = z.object({
  key: z.string().min(3).max(80),
  id: z.number().int().positive(),
  mediaType: z.enum(["movie", "tv", "anime"]),
  title: z.string().min(1).max(300),
  posterPath: z.string().nullable().default(null),
  rating: z.number().min(0).max(10).default(0),
  year: z.string().max(10).default(""),
  genres: z.array(z.string()).optional(),
  addedAt: z.number().int().positive().default(() => Date.now()),
});

const playlistSchema = z.object({
  id: z.string().min(1).max(120),
  name: z.string().min(1).max(60),
  description: z.string().max(200).default(""),
  items: z.array(playlistItemSchema).max(200).default([]),
  createdAt: z.number().int().positive().optional(),
  updatedAt: z.number().int().positive().optional(),
});

const postSchema = z.union([
  z.object({ playlist: playlistSchema }),
  z.object({ playlists: z.array(playlistSchema).max(50) }),
]);

const deleteSchema = z.object({
  playlistId: z.string().min(1).max(120),
});

export async function GET(request: Request) {
  const session = await getSessionFromRequest(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = getDb();
  if (!db) {
    return NextResponse.json({ synced: false, playlists: [] });
  }

  const rows = await db
    .select()
    .from(customPlaylists)
    .where(eq(customPlaylists.userId, session.userId))
    .orderBy(desc(customPlaylists.updatedAt))
    .limit(50);

  return NextResponse.json({
    synced: true,
    playlists: rows.map((r) => ({
      id: r.playlistId,
      name: r.name,
      description: r.description,
      items: Array.isArray(r.items) ? r.items : [],
      createdAt: r.createdAt.getTime(),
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
      { error: "Invalid playlists payload", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const db = getDb();
  if (!db) {
    return NextResponse.json({ synced: false, ok: true });
  }

  const list =
    "playlists" in parsed.data ? parsed.data.playlists : [parsed.data.playlist];

  for (const pl of list) {
    const createdDate = pl.createdAt ? new Date(pl.createdAt) : new Date();
    const updatedDate = pl.updatedAt ? new Date(pl.updatedAt) : new Date();

    await db
      .insert(customPlaylists)
      .values({
        id: `${session.userId}:${pl.id}`,
        userId: session.userId,
        playlistId: pl.id,
        name: pl.name,
        description: pl.description,
        items: pl.items,
        createdAt: createdDate,
        updatedAt: updatedDate,
      })
      .onConflictDoUpdate({
        target: [customPlaylists.userId, customPlaylists.playlistId],
        set: {
          name: pl.name,
          description: pl.description,
          items: pl.items,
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
    .delete(customPlaylists)
    .where(
      and(
        eq(customPlaylists.userId, session.userId),
        eq(customPlaylists.playlistId, parsed.data.playlistId)
      )
    );

  return NextResponse.json({ synced: true, ok: true });
}
