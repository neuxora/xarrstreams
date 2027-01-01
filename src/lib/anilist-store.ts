/**
 * Simpanan jawaban AniList di browser. AniList membatasi permintaan per IP, jadi data lama
 * lebih baik daripada halaman kosong. Memakai Cache Storage, bukan localStorage, supaya tidak
 * memakan jatah progres tontonan. Di server semua fungsi ini tidak melakukan apa-apa.
 */
const CACHE_NAME = "xarrstreams-anilist";
const MAX_AGE_MS = 7 * 86400 * 1000;
const MAX_ENTRIES = 120;

interface StoredAnswer<T> {
  data: T;
  savedAt: number;
}

const available = () => typeof window !== "undefined" && "caches" in window;
const toUrl = (key: string) => `https://anilist.local/?k=${encodeURIComponent(key)}`;

/** `start`/`end` jadwal tayang berubah tiap 30 menit; tanpa keduanya data lama tetap ketemu. */
export function storeKey(query: string, variables: Record<string, unknown>): string {
  const stable = Object.entries(variables).filter(([name]) => name !== "start" && name !== "end");
  return `${query.slice(0, 64)}:${JSON.stringify(stable)}`;
}

export async function readAnswer<T>(key: string): Promise<StoredAnswer<T> | null> {
  if (!available()) return null;
  try {
    const hit = await (await caches.open(CACHE_NAME)).match(toUrl(key));
    const answer = hit ? ((await hit.json()) as StoredAnswer<T>) : null;
    return answer && Date.now() - answer.savedAt < MAX_AGE_MS ? answer : null;
  } catch {
    return null;
  }
}

export async function saveAnswer<T>(key: string, data: T): Promise<void> {
  if (!available()) return;
  try {
    const cache = await caches.open(CACHE_NAME);
    // Hapus dulu supaya entri yang baru dipakai pindah ke urutan terakhir.
    await cache.delete(toUrl(key));
    await cache.put(toUrl(key), Response.json({ data, savedAt: Date.now() }));
    const keys = await cache.keys();
    await Promise.all(keys.slice(0, -MAX_ENTRIES).map((entry) => cache.delete(entry)));
  } catch {
    // Mode privat atau penyimpanan penuh: cukup tanpa simpanan.
  }
}
