import { z } from "zod";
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

const backupMyListItemSchema = z.object({
  key: z.string().min(3).max(80),
  id: z.number().int().positive(),
  mediaType: z.enum(["movie", "tv", "anime"]),
  title: z.string().min(1).max(300),
  posterPath: z.string().nullable(),
  rating: z.number().min(0).max(10).default(0),
  year: z.string().max(10).default(""),
  genres: z.array(z.string()).optional(),
  addedAt: z.number().default(() => Date.now()),
});

const backupProgressItemSchema = z.object({
  key: z.string().min(3).max(80),
  id: z.number().int().positive(),
  malId: z.number().int().positive().optional(),
  mediaType: z.enum(["movie", "tv", "anime"]),
  title: z.string().min(1).max(300),
  backdropPath: z.string().nullable(),
  season: z.number().int().positive().optional(),
  episode: z.number().int().positive().optional(),
  currentTime: z.number().min(0),
  duration: z.number().min(0),
  updatedAt: z.number().default(() => Date.now()),
});

const backupSchema = z.object({
  version: z.number().int().positive().default(1),
  exportedAt: z.number().optional(),
  myList: z.array(backupMyListItemSchema).max(1000).default([]),
  continueWatching: z.array(backupProgressItemSchema).max(500).default([]),
  watchedEpisodes: z
    .record(z.string(), z.array(z.number().int().positive()))
    .default({}),
  tasteGenres: z.array(z.string()).max(3).default([]),
});

export function exportBackupPayload() {
  return {
    version: 1,
    exportedAt: Date.now(),
    myList: getMyList(),
    continueWatching: getContinueWatching(),
    watchedEpisodes: getWatchedEpisodes(),
    tasteGenres: getTasteGenres(),
  };
}

export function importBackupPayload(rawJson: string): {
  addedMyList: number;
  addedHistory: number;
} {
  if (!isBrowser()) {
    throw new Error("Backup import is only supported in the browser.");
  }
  const parsedJson = JSON.parse(rawJson) as unknown;
  const parsed = backupSchema.safeParse(parsedJson);
  if (!parsed.success) {
    throw new Error("Invalid XarrStreams backup file format.");
  }

  const data = parsed.data;

  // Merge My List without deleting existing entries
  const existingList = getMyList();
  const existingKeys = new Set(existingList.map((i) => i.key));
  const newMyListItems = data.myList.filter((i) => !existingKeys.has(i.key));
  const mergedList = [...existingList, ...newMyListItems];
  window.localStorage.setItem(MY_LIST_KEY, JSON.stringify(mergedList));

  // Merge Continue Watching keeping the most recent timestamp per key
  const progressMap = new Map<string, WatchProgressItem>();
  for (const item of getContinueWatching()) {
    progressMap.set(item.key, item);
  }
  let addedHistory = 0;
  for (const incoming of data.continueWatching) {
    const prev = progressMap.get(incoming.key);
    if (!prev) {
      progressMap.set(incoming.key, incoming);
      addedHistory += 1;
    } else if (incoming.updatedAt > prev.updatedAt) {
      progressMap.set(incoming.key, incoming);
    }
  }
  const mergedProgress = Array.from(progressMap.values())
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .slice(0, 30);
  window.localStorage.setItem(
    CONTINUE_WATCHING_KEY,
    JSON.stringify(mergedProgress)
  );

  // Merge Watched Episodes
  const existingWatched = getWatchedEpisodes();
  for (const [k, eps] of Object.entries(data.watchedEpisodes)) {
    const mergedSet = new Set([...(existingWatched[k] || []), ...eps]);
    existingWatched[k] = Array.from(mergedSet).sort((a, b) => a - b);
  }
  window.localStorage.setItem(
    WATCHED_EPISODES_KEY,
    JSON.stringify(existingWatched)
  );

  // Fill Taste Genres only if empty
  if (getTasteGenres().length === 0 && data.tasteGenres.length > 0) {
    window.localStorage.setItem(
      TASTE_GENRES_KEY,
      JSON.stringify(data.tasteGenres.slice(0, 3))
    );
  }

  emitSync();
  return {
    addedMyList: newMyListItems.length,
    addedHistory,
  };
}
