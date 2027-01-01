import { getTrendingAnime } from "@/lib/anilist";
import { buildWatchHref } from "@/lib/urls";
import type { MediaItem } from "@/types/media";

interface RandomPick {
  item?: MediaItem | null;
  watchHref?: string;
}

/**
 * Judul acak untuk tombol "Kejutkan Saya". Anime dipilih di browser karena AniList
 * memblokir Cloudflare Workers; porsinya 16 dari 36, sama seperti kumpulan di /api/random.
 */
export async function fetchRandomPick(genres: string[] = []): Promise<RandomPick> {
  if (genres.length === 0 && Math.random() < 16 / 36) {
    const anime = await getTrendingAnime(16);
    if (anime.length > 0) {
      const item = anime[Math.floor(Math.random() * anime.length)];
      return { item, watchHref: buildWatchHref(item) };
    }
  }
  const qs = genres.length > 0 ? `?genres=${encodeURIComponent(genres.join(","))}` : "";
  const res = await fetch(`/api/random${qs}`);
  return (await res.json()) as RandomPick;
}
