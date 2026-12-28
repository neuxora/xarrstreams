import { NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { MAX_SUBTITLE_FILE_BYTES } from "@/lib/subtitles";

const fetchQuerySchema = z.object({
  url: z.string().url().max(2000),
});

const ALLOWED_HOST_SUFFIXES = [
  "opensubtitles-v3.strem.io",
  "subs-v1.strem.io",
  ".strem.io",
  ".opensubtitles.org",
  "dl.opensubtitles.org",
  "sub.wyzie.io",
  "sub.wyzie.ru",
];

function isAllowedSubtitleHost(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:") return false;
    const host = parsed.hostname.toLowerCase();
    return ALLOWED_HOST_SUFFIXES.some((allowed) =>
      allowed.startsWith(".") ? host.endsWith(allowed) : host === allowed
    );
  } catch {
    return false;
  }
}

export async function GET(request: Request) {
  const ip = getClientIp(request);
  const rate = checkRateLimit(`subtitles-fetch:${ip}`, 30, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please try again shortly." },
      { status: 429 }
    );
  }

  const { searchParams } = new URL(request.url);
  const parsed = fetchQuerySchema.safeParse({
    url: searchParams.get("url") ?? "",
  });

  if (!parsed.success || !isAllowedSubtitleHost(parsed.data.url)) {
    return NextResponse.json(
      { error: "Invalid or disallowed subtitle URL." },
      { status: 400 }
    );
  }

  try {
    const upstream = await fetch(parsed.data.url, {
      headers: {
        Accept: "text/plain, text/vtt, application/x-subrip, */*",
        "User-Agent": "XarrStreams/1.0",
      },
      next: { revalidate: 86400 },
    });

    if (!upstream.ok) {
      return NextResponse.json(
        { error: "Failed to download subtitle file." },
        { status: 502 }
      );
    }

    const contentLength = Number(upstream.headers.get("content-length") || "0");
    if (contentLength > MAX_SUBTITLE_FILE_BYTES) {
      return NextResponse.json(
        { error: "Subtitle file exceeds maximum allowed size." },
        { status: 413 }
      );
    }

    const text = await upstream.text();
    if (text.length > MAX_SUBTITLE_FILE_BYTES) {
      return NextResponse.json(
        { error: "Subtitle file exceeds maximum allowed size." },
        { status: 413 }
      );
    }

    return new NextResponse(text, {
      status: 200,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800",
        "Cloudflare-CDN-Cache-Control":
          "public, max-age=86400, stale-while-revalidate=604800",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to fetch subtitle content." },
      { status: 502 }
    );
  }
}
