import { z } from "zod";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { getDiscoverMedia } from "@/lib/tmdb";

const discoverQuerySchema = z.object({
  mediaType: z.enum(["movie", "tv"]).default("movie"),
  genre: z.string().max(30).optional(),
  year: z.string().regex(/^(all|\d{4})$/).optional(),
  country: z.string().regex(/^(all|[A-Z]{2})$/).optional(),
  minRating: z.coerce.number().min(0).max(10).optional(),
  sortBy: z
    .enum([
      "popularity.desc",
      "vote_average.desc",
      "primary_release_date.desc",
      "first_air_date.desc",
    ])
    .default("popularity.desc"),
  page: z.coerce.number().int().min(1).max(50).default(1),
  provider: z.string().max(20).optional(),
  withNetworks: z.string().regex(/^[\d,|]+$/).max(30).optional(),
  withCompanies: z.string().regex(/^[\d,|]+$/).max(30).optional(),
});

export async function GET(request: Request) {
  const ip = getClientIp(request);
  const rate = checkRateLimit(`discover:${ip}`, 30, 60_000);
  if (!rate.allowed) {
    return Response.json(
      { error: "Too many requests. Please try again shortly." },
      { status: 429 }
    );
  }

  const { searchParams } = new URL(request.url);
  const parsed = discoverQuerySchema.safeParse({
    mediaType: searchParams.get("mediaType") ?? "movie",
    genre: searchParams.get("genre") ?? undefined,
    year: searchParams.get("year") ?? undefined,
    country: searchParams.get("country") ?? undefined,
    minRating: searchParams.get("minRating") ?? undefined,
    sortBy: searchParams.get("sortBy") ?? "popularity.desc",
    page: searchParams.get("page") ?? 1,
    provider: searchParams.get("provider") ?? undefined,
    withNetworks: searchParams.get("withNetworks") ?? undefined,
    withCompanies: searchParams.get("withCompanies") ?? undefined,
  });

  if (!parsed.success) {
    return Response.json(
      { error: "Invalid discover parameters", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const results = await getDiscoverMedia({
    mediaType: parsed.data.mediaType,
    genre: parsed.data.genre,
    year: parsed.data.year,
    country: parsed.data.country,
    minRating: parsed.data.minRating,
    sortBy: parsed.data.sortBy,
    page: parsed.data.page,
    watchProvider: parsed.data.provider,
    withNetworks: parsed.data.withNetworks,
    withCompanies: parsed.data.withCompanies,
  });

  return Response.json(
    { results },
    {
      headers: {
        // Disimpan juga di browser, karena jawaban dari cache edge tetap dihitung sebagai request Worker.
        // Hasil kosong bisa berarti TMDB sedang gagal, jadi tidak ditahan di browser.
        "Cache-Control": `public, max-age=${results.length > 0 ? 3600 : 0}, s-maxage=3600, stale-while-revalidate=86400`,
        "Cloudflare-CDN-Cache-Control":
          "public, max-age=3600, stale-while-revalidate=86400",
      },
    }
  );
}
