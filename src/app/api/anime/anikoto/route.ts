import { NextResponse } from "next/server";
import { z } from "zod";
import { resolveAnikotoEpisode } from "@/lib/anikoto";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const anikotoQuerySchema = z.object({
  title: z.string().trim().min(1).max(200),
  malId: z.coerce.number().int().positive().optional(),
  episode: z.coerce.number().int().min(1).max(5000),
  dub: z
    .enum(["0", "1", "true", "false"])
    .optional()
    .transform((v) => v === "1" || v === "true"),
  year: z
    .string()
    .trim()
    .regex(/^\d{4}$/)
    .optional(),
});

export async function GET(request: Request) {
  const ip = getClientIp(request);
  const rate = checkRateLimit(`anikoto:${ip}`, 20, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please try again shortly." },
      { status: 429 }
    );
  }

  const { searchParams } = new URL(request.url);
  const rawMalId = searchParams.get("malId")?.trim();
  const rawYear = searchParams.get("year")?.trim();
  const rawDub = searchParams.get("dub")?.trim();

  const parsed = anikotoQuerySchema.safeParse({
    title: searchParams.get("title") ?? "",
    malId: rawMalId ? rawMalId : undefined,
    episode: searchParams.get("episode") ?? "",
    dub: rawDub ? rawDub : undefined,
    year: rawYear ? rawYear : undefined,
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid query parameters", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  try {
    const resolved = await resolveAnikotoEpisode(parsed.data);
    if (!resolved || (!resolved.megaplayUrl && !resolved.vidtubeUrl)) {
      return NextResponse.json(
        { error: "Episode source not found." },
        { status: 404 }
      );
    }

    return NextResponse.json(resolved, {
      headers: {
        "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=43200",
        "Cloudflare-CDN-Cache-Control":
          "public, max-age=3600, stale-while-revalidate=43200",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to resolve upstream anime source." },
      { status: 502 }
    );
  }
}
