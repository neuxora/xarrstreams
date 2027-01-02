import type { SubtitleCue } from "@/lib/subtitles";

/** Subtitle bahasa asal yang bisa diterjemahkan. `lang` kosong untuk file sendiri. */
export interface SourceSubtitle {
  cues: SubtitleCue[];
  label: string;
  lang: string;
}

/** Subtitle terakhir untuk satu film atau episode, supaya muncul lagi setelah halaman dimuat ulang. */
export interface SavedSubtitle {
  source: SourceSubtitle;
  cues: SubtitleCue[];
  label: string;
  /** Ada bila sedang atau sudah diterjemahkan. `finished` berisi awal tiap bagian yang selesai. */
  translation?: { title: string; finished: number[] };
}

// Cache Storage, bukan localStorage: satu film bisa 300 KB dan akan memakan jatah progres tontonan.
const CACHE_NAME = "xarrstreams-subtitles-v1";
const MAX_ENTRIES = 40;

const toUrl = (key: string) => `https://subtitle.local/?k=${encodeURIComponent(key)}`;

// Berurutan, supaya simpanan lama tidak menimpa yang baru atau yang sudah dihapus.
let queue: Promise<unknown> = Promise.resolve();

function enqueue<T>(work: (cache: Cache) => Promise<T>): Promise<T | null> {
  const next = queue.then(async () => {
    try {
      return await work(await caches.open(CACHE_NAME));
    } catch {
      // Mode privat atau penyimpanan penuh: subtitle tetap tampil, hanya tidak tersimpan.
      return null;
    }
  });
  queue = next;
  return next;
}

export function readSavedSubtitle(key: string): Promise<SavedSubtitle | null> {
  return enqueue(async (cache) => {
    const hit = await cache.match(toUrl(key));
    return hit ? ((await hit.json()) as SavedSubtitle) : null;
  });
}

export function saveSubtitle(key: string, saved: SavedSubtitle): void {
  void enqueue(async (cache) => {
    await cache.put(toUrl(key), Response.json(saved));
    const keys = await cache.keys();
    await Promise.all(keys.slice(0, -MAX_ENTRIES).map((entry) => cache.delete(entry)));
  });
}

export function deleteSavedSubtitle(key: string): void {
  void enqueue((cache) => cache.delete(toUrl(key)));
}
