import { NextResponse } from "next/server";
import { and, desc, eq, ilike, isNotNull, ne, not } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { users } from "@/db/schema";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const leaderboardQuerySchema = z.object({
  sort: z.enum(["xp", "streak"]).default("xp"),
  limit: z.coerce.number().int().min(1).max(50).default(25),
});

export async function GET(request: Request) {
  const ip = getClientIp(request);
  const rate = checkRateLimit(`leaderboard:${ip}`, 30, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please try again shortly." },
      { status: 429 }
    );
  }

  const { searchParams } = new URL(request.url);
  const parsed = leaderboardQuerySchema.safeParse({
    sort: searchParams.get("sort") ?? "xp",
    limit: searchParams.get("limit") ?? 25,
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid leaderboard query", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const db = getDb();
  if (!db) {
    return NextResponse.json({
      configured: false,
      sort: parsed.data.sort,
      entries: [],
    });
  }

  const orderCol =
    parsed.data.sort === "streak" ? desc(users.streakDays) : desc(users.xp);

  const rows = await db
    .select({
      id: users.id,
      name: users.name,
      username: users.username,
      image: users.image,
      xp: users.xp,
      streakDays: users.streakDays,
      equippedBadge: users.equippedBadge,
      equippedBorder: users.equippedBorder,
      unlockedBadges: users.unlockedBadges,
    })
    .from(users)
    .where(
      and(
        eq(users.isPublic, true),
        ne(users.id, "guest"),
        not(ilike(users.email, "%@guest.xarrstreams.local")),
        isNotNull(users.username)
      )
    )
    .orderBy(orderCol, desc(users.xp))
    .limit(parsed.data.limit);

  const entries = rows.map((row, idx) => ({
    rank: idx + 1,
    id: row.id,
    name: row.name || row.username || "Viewer",
    username: row.username,
    image: row.image,
    xp: row.xp,
    streakDays: row.streakDays,
    equippedBadge: row.equippedBadge,
    equippedBorder: row.equippedBorder,
    unlockedBadgesCount: Array.isArray(row.unlockedBadges)
      ? row.unlockedBadges.length
      : 0,
  }));

  return NextResponse.json(
    {
      configured: true,
      sort: parsed.data.sort,
      entries,
    },
    {
      headers: {
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
      },
    }
  );
}
