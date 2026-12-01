import { NextResponse } from "next/server";
import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { mediaVotes } from "@/db/schema";
import { getSessionFromRequest } from "@/lib/auth";

const mediaKeySchema = z
  .string()
  .min(3)
  .max(80)
  .regex(/^(movie|tv|anime):\d+$/);

const postVoteSchema = z.object({
  mediaKey: mediaKeySchema,
  vote: z.union([z.literal(1), z.literal(-1), z.literal(0)]),
});

async function readVoteSummary(
  db: NonNullable<ReturnType<typeof getDb>>,
  mediaKey: string,
  userId: string | null
) {
  const aggRows = await db
    .select({
      upvotes: sql<number>`coalesce(sum(case when ${mediaVotes.vote} = 1 then 1 else 0 end), 0)::int`,
      downvotes: sql<number>`coalesce(sum(case when ${mediaVotes.vote} = -1 then 1 else 0 end), 0)::int`,
    })
    .from(mediaVotes)
    .where(eq(mediaVotes.mediaKey, mediaKey));

  let userVote = 0;
  if (userId) {
    const mine = await db
      .select({ vote: mediaVotes.vote })
      .from(mediaVotes)
      .where(
        and(eq(mediaVotes.userId, userId), eq(mediaVotes.mediaKey, mediaKey))
      )
      .limit(1);
    if (mine.length > 0) {
      userVote = mine[0].vote === 1 ? 1 : mine[0].vote === -1 ? -1 : 0;
    }
  }

  return {
    upvotes: aggRows[0]?.upvotes ?? 0,
    downvotes: aggRows[0]?.downvotes ?? 0,
    userVote,
  };
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const parsed = mediaKeySchema.safeParse(searchParams.get("mediaKey") ?? "");
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid mediaKey query" },
      { status: 400 }
    );
  }

  const db = getDb();
  if (!db) {
    return NextResponse.json({
      configured: false,
      upvotes: 0,
      downvotes: 0,
      userVote: 0,
    });
  }

  const session = await getSessionFromRequest(request);
  const summary = await readVoteSummary(
    db,
    parsed.data,
    session?.userId ?? null
  );

  return NextResponse.json({
    configured: true,
    ...summary,
  });
}

export async function POST(request: Request) {
  const session = await getSessionFromRequest(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = postVoteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid vote payload", details: parsed.error.flatten() },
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

  const { mediaKey, vote } = parsed.data;
  if (vote === 0) {
    await db
      .delete(mediaVotes)
      .where(
        and(
          eq(mediaVotes.userId, session.userId),
          eq(mediaVotes.mediaKey, mediaKey)
        )
      );
  } else {
    await db
      .insert(mediaVotes)
      .values({
        id: `${session.userId}:${mediaKey}`,
        userId: session.userId,
        mediaKey,
        vote,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: [mediaVotes.userId, mediaVotes.mediaKey],
        set: {
          vote,
          updatedAt: new Date(),
        },
      });
  }

  const summary = await readVoteSummary(db, mediaKey, session.userId);
  return NextResponse.json({
    configured: true,
    ...summary,
  });
}
