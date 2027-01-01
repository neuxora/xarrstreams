import { unstable_cache } from "next/cache";

/**
 * Panggil saat data TMDB/AniList kosong: halaman fallback tetap tampil, tetapi
 * cache ISR-nya habis dalam 5 menit, bukan 12–24 jam. Next memakai `revalidate`
 * terkecil yang ditemui selama render. `connection()`/`no-store` tidak bisa
 * dipakai di sini karena melempar error pada halaman statis.
 */
export const shortenPageCache = unstable_cache(
  async () => true,
  ["shorten-page-cache"],
  { revalidate: 300 }
);
