import type {
  MyListItem,
  UserSettings,
  WatchProgressItem,
} from "@/types/media";

const MY_LIST_KEY = "xarrstreams_my_list";
const CONTINUE_WATCHING_KEY = "xarrstreams_continue_watching";
const WATCHED_EPISODES_KEY = "xarrstreams_watched_episodes";
const TASTE_GENRES_KEY = "xarrstreams_taste_genres";
const SETTINGS_KEY = "xarrstreams_settings";

export const STORAGE_SYNC_EVENT = "xarrstreams:storage-sync";

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function emitSync() {
  if (isBrowser()) {
    window.dispatchEvent(new CustomEvent(STORAGE_SYNC_EVENT));
  }
}

export function getMyList(): MyListItem[] {
  if (!isBrowser()) return [];
  return safeParse<MyListItem[]>(window.localStorage.getItem(MY_LIST_KEY), []);
}

export function saveMyList(items: MyListItem[]): void {
  if (!isBrowser()) return;
  window.localStorage.setItem(MY_LIST_KEY, JSON.stringify(items));
  emitSync();
}

export function isInMyList(key: string): boolean {
  return getMyList().some((item) => item.key === key);
}

export function toggleMyListItem(item: Omit<MyListItem, "addedAt">): {
  added: boolean;
  items: MyListItem[];
} {
  const list = getMyList();
  const exists = list.some((entry) => entry.key === item.key);
  const next = exists
    ? list.filter((entry) => entry.key !== item.key)
    : [{ ...item, addedAt: Date.now() }, ...list];
  saveMyList(next);
  return { added: !exists, items: next };
}

export function getContinueWatching(): WatchProgressItem[] {
  if (!isBrowser()) return [];
  const items = safeParse<WatchProgressItem[]>(
    window.localStorage.getItem(CONTINUE_WATCHING_KEY),
    []
  );
  return [...items].sort((a, b) => b.updatedAt - a.updatedAt);
}

export function saveContinueWatchingItem(item: WatchProgressItem): void {
  if (!isBrowser()) return;
  const list = getContinueWatching();
  const filtered = list.filter((entry) => entry.key !== item.key);
  const next = [item, ...filtered].slice(0, 30);
  window.localStorage.setItem(CONTINUE_WATCHING_KEY, JSON.stringify(next));
  emitSync();
}

export function getProgressForKey(key: string): WatchProgressItem | null {
  return getContinueWatching().find((item) => item.key === key) || null;
}

export function removeContinueWatchingItem(key: string): WatchProgressItem[] {
  if (!isBrowser()) return [];
  const next = getContinueWatching().filter((entry) => entry.key !== key);
  window.localStorage.setItem(CONTINUE_WATCHING_KEY, JSON.stringify(next));
  emitSync();
  return next;
}

export function clearContinueWatching(): void {
  if (!isBrowser()) return;
  window.localStorage.removeItem(CONTINUE_WATCHING_KEY);
  emitSync();
}

export function getWatchedEpisodes(): Record<string, number[]> {
  if (!isBrowser()) return {};
  return safeParse<Record<string, number[]>>(
    window.localStorage.getItem(WATCHED_EPISODES_KEY),
    {}
  );
}

export function markEpisodeWatched(mediaKey: string, episode: number): void {
  if (!isBrowser()) return;
  const map = getWatchedEpisodes();
  const current = new Set(map[mediaKey] || []);
  current.add(episode);
  map[mediaKey] = Array.from(current).sort((a, b) => a - b);
  window.localStorage.setItem(WATCHED_EPISODES_KEY, JSON.stringify(map));
  emitSync();
}

export function getTasteGenres(): string[] {
  if (!isBrowser()) return [];
  return safeParse<string[]>(window.localStorage.getItem(TASTE_GENRES_KEY), []);
}

export function saveTasteGenres(genres: string[]): void {
  if (!isBrowser()) return;
  window.localStorage.setItem(
    TASTE_GENRES_KEY,
    JSON.stringify(genres.slice(0, 3))
  );
  emitSync();
}

export const DEFAULT_SETTINGS: UserSettings = {
  ambientGlow: true,
  defaultSub: process.env.NEXT_PUBLIC_DEFAULT_SUB || "id",
};

export function getUserSettings(): UserSettings {
  if (!isBrowser()) return DEFAULT_SETTINGS;
  return {
    ...DEFAULT_SETTINGS,
    ...safeParse<Partial<UserSettings>>(
      window.localStorage.getItem(SETTINGS_KEY),
      {}
    ),
  };
}

export function saveUserSettings(settings: UserSettings): void {
  if (!isBrowser()) return;
  window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  emitSync();
}
