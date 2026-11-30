import { NextResponse } from "next/server";
import { and, asc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { myList, users } from "@/db/schema";

const itemSchema = z.object({
  userId: z.string().min(1).max(120).default("guest"),
  mediaKey: z.string().min(3).max(80),
  mediaId: z.number().int().positive(),
  mediaType: z.enum(["movie", "tv", "anime"]),
  title: z.string().min(1).max(300),
  posterPath: z.string().nullable().optional(),
  rating: z.number().min(0).max(10).default(0),
  year: z.string().max(10).default(""),
  genres: z.array(z.string()).default([]),
  position: z.number().int().min(0).default(0),
});

const reorderSchema = z.object({
  userId: z.string().min(1).max(120).default("guest"),
  keys: z.array(z.string().min(3).max(80)).max(500),
});

const deleteSchema = z.object({
  userId: z.string().min(1).max(120).default("guest"),
  mediaKey: z.string().min(3).max(80),
});

async function ensureUser(
  db: NonNullable<ReturnType<typeof getDb>>,
  userId: string
) {
  await db
    .insert(users)
    .values({
      id: userId,
      email: `${userId}@guest.xarrstreams.local`,
      name: userId === "guest" ? "Guest Viewer" : userId,
      isPublic: false,
    })
    .onConflictDoNothing();
}

export async function GET(request: Request) {
  const db = getDb();
  if (!db) {
    return NextResponse.json({ synced: false, items: [] });
  }

  const { searchParams } = new URL(request.url);
  const userId = (searchParams.get("userId") || "guest").slice(0, 120);

  const rows = await db
    .select()
    .from(myList)
    .where(eq(myList.userId, userId))
    .orderBy(asc(myList.position));

  return NextResponse.json({ synced: true, items: rows });
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = itemSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid My List payload", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const db = getDb();
  if (!db) {
    return NextResponse.json({ synced: false, ok: true });
  }

  const d = parsed.data;
  await ensureUser(db, d.userId);

  await db
    .insert(myList)
    .values({
      id: `${d.userId}:${d.mediaKey}`,
      userId: d.userId,
      mediaKey: d.mediaKey,
      mediaId: d.mediaId,
      mediaType: d.mediaType,
      title: d.title,
      posterPath: d.posterPath ?? null,
      rating: d.rating,
      year: d.year,
      genres: d.genres,
      position: d.position,
    })
    .onConflictDoUpdate({
      target: [myList.userId, myList.mediaKey],
      set: {
        title: d.title,
        posterPath: d.posterPath ?? null,
        rating: d.rating,
        position: d.position,
      },
    });

  return NextResponse.json({ synced: true, ok: true });
}

export async function PUT(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = reorderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid reorder payload", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const db = getDb();
  if (!db) {
    return NextResponse.json({ synced: false, ok: true });
  }

  const { userId, keys } = parsed.data;
  await Promise.all(
    keys.map((key, index) =>
      db
        .update(myList)
        .set({ position: index })
        .where(and(eq(myList.userId, userId), eq(myList.mediaKey, key)))
    )
  );

  return NextResponse.json({ synced: true, ok: true });
}

export async function DELETE(request: Request) {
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
    .delete(myList)
    .where(
      and(
        eq(myList.userId, parsed.data.userId),
        eq(myList.mediaKey, parsed.data.mediaKey)
      )
    );

  return NextResponse.json({ synced: true, ok: true });
}
