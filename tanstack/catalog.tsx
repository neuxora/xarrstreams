import { createServerFn } from "@tanstack/react-start";
import { setResponseHeaders } from "@tanstack/react-start/server";
import { z } from "zod";
import { getDiscoverMedia, getTmdbGenres } from "@/lib/tmdb";
import { cacheHeaders } from "./page";

export const getCatalog = createServerFn({ method: "GET" })
  .validator(z.enum(["movie", "tv"]))
  .handler(async ({ data: mediaType }) => {
    const [genres, popular] = await Promise.all([
      getTmdbGenres(mediaType),
      getDiscoverMedia({ mediaType, sortBy: "popularity.desc", page: 1 }),
    ]);
    setResponseHeaders(new Headers(cacheHeaders(43200, popular.length > 0)));
    return { mediaType, genres, popular };
  });
