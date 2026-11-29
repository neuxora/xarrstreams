import { NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const ALLOWED_HOSTS = new Set(["image.tmdb.org", "s4.anilist.co"]);

const querySchema = z.object({
  url: z.string().url(),
});

export async function GET(request: Request) {
  const ip = getClientIp(request);
  const rate = checkRateLimit(`poster:${ip}`, 60, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please try again shortly." },
      { status: 429 }
    );
  }

  const { searchParams } = new URL(request.url);
  const parsed = querySchema.safeParse({
    url: searchParams.get("url"),
  });
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid image URL" }, { status: 400 });
  }

  let targetUrl: URL;
  try {
    targetUrl = new URL(parsed.data.url);
  } catch {
    return NextResponse.json({ error: "Malformed image URL" }, { status: 400 });
  }

  if (
    targetUrl.protocol !== "https:" ||
    !ALLOWED_HOSTS.has(targetUrl.hostname)
  ) {
    return NextResponse.json(
      { error: "Image host is not permitted" },
      { status: 400 }
    );
  }

  try {
    const upstream = await fetch(targetUrl.toString(), {
      headers: {
        Accept: "image/avif,image/webp,image/apng,image/*,*/*;q=0.8",
        "User-Agent": "Mozilla/5.0 (compatible; XarrStreams/1.0)",
      },
      signal: AbortSignal.timeout(8000),
    });
    if (!upstream.ok) {
      return NextResponse.json(
        { error: "Failed to fetch upstream image" },
        { status: 502 }
      );
    }

    const contentType = upstream.headers.get("content-type") || "";
    if (!contentType.startsWith("image/")) {
      return NextResponse.json(
        { error: "Upstream response is not an image" },
        { status: 400 }
      );
    }

    const bytes = await upstream.arrayBuffer();
    return new NextResponse(bytes, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=86400, s-maxage=86400",
        "Cloudflare-CDN-Cache-Control":
          "public, max-age=86400, stale-while-revalidate=604800",
        "Access-Control-Allow-Origin": "*",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Upstream image request timed out" },
      { status: 504 }
    );
  }
}
