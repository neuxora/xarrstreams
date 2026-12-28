import { z } from "zod";
import {
  computeStreakUpdate,
  evaluateUnlockedBadges,
  getUtcDateString,
  XP_RULES,
  type XpEventType,
} from "@/lib/gamification";
import type { PlayerServerId } from "@/lib/servers";
import type {
  CustomPlaylist,
  MediaType,
  MyListItem,
  UserSettings,
  WatchDiaryEntry,
  WatchProgressItem,
} from "@/types/media";

const MY_LIST_KEY = "xarrstreams_my_list";
const CONTINUE_WATCHING_KEY = "xarrstreams_continue_watching";
const WATCHED_EPISODES_KEY = "xarrstreams_watched_episodes";
const TASTE_GENRES_KEY = "xarrstreams_taste_genres";
const SETTINGS_KEY = "xarrstreams_settings";
const PREFERRED_SERVERS_KEY = "xarrstreams_preferred_servers";
const PLAYLISTS_KEY = "xarrstreams_playlists";
const WATCH_DIARY_KEY = "xarrstreams_watch_diary";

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

export function markEpisodesUpTo(mediaKey: string, maxEpisode: number): void {
  if (!isBrowser() || maxEpisode < 1) return;
  const map = getWatchedEpisodes();
  const current = new Set(map[mediaKey] || []);
  for (let ep = 1; ep <= Math.floor(maxEpisode); ep++) {
    current.add(ep);
  }
  map[mediaKey] = Array.from(current).sort((a, b) => a - b);
  window.localStorage.setItem(WATCHED_EPISODES_KEY, JSON.stringify(map));
  emitSync();
}

export function toggleEpisodeWatched(mediaKey: string, episode: number): boolean {
  if (!isBrowser()) return false;
  const map = getWatchedEpisodes();
  const current = new Set(map[mediaKey] || []);
  let watched = false;
  if (current.has(episode)) {
    current.delete(episode);
    watched = false;
  } else {
    current.add(episode);
    watched = true;
  }
  map[mediaKey] = Array.from(current).sort((a, b) => a - b);
  window.localStorage.setItem(WATCHED_EPISODES_KEY, JSON.stringify(map));
  emitSync();
  return watched;
}

export function getPlaylists(): CustomPlaylist[] {
  if (!isBrowser()) return [];
  const items = safeParse<CustomPlaylist[]>(
    window.localStorage.getItem(PLAYLISTS_KEY),
    []
  );
  return [...items].sort((a, b) => b.updatedAt - a.updatedAt);
}

export function savePlaylists(playlists: CustomPlaylist[]): void {
  if (!isBrowser()) return;
  window.localStorage.setItem(PLAYLISTS_KEY, JSON.stringify(playlists));
  emitSync();
}

function syncPlaylistCloud(playlist: CustomPlaylist): void {
  if (!isBrowser()) return;
  fetch("/api/playlists", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ playlist }),
  }).catch(() => {});
}

function deletePlaylistCloud(playlistId: string): void {
  if (!isBrowser()) return;
  fetch("/api/playlists", {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ playlistId }),
  }).catch(() => {});
}

function syncDiaryCloud(entry: WatchDiaryEntry): void {
  if (!isBrowser()) return;
  fetch("/api/diary", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ entry }),
  }).catch(() => {});
}

function deleteDiaryCloud(mediaKey: string): void {
  if (!isBrowser()) return;
  fetch("/api/diary", {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ mediaKey }),
  }).catch(() => {});
}

export function mergeCloudDiary(cloudEntries: WatchDiaryEntry[]): {
  merged: WatchDiaryEntry[];
  toUpload: WatchDiaryEntry[];
} {
  const local = getWatchDiary();
  const byKey = new Map<string, WatchDiaryEntry>();
  const toUpload: WatchDiaryEntry[] = [];

  for (const c of cloudEntries) {
    byKey.set(c.key, c);
  }
  for (const l of local) {
    const existing = byKey.get(l.key);
    if (!existing || l.updatedAt > existing.updatedAt) {
      byKey.set(l.key, l);
      toUpload.push(l);
    }
  }

  const merged = Array.from(byKey.values()).sort((a, b) => b.updatedAt - a.updatedAt);
  if (isBrowser()) {
    window.localStorage.setItem(WATCH_DIARY_KEY, JSON.stringify(merged));
    emitSync();
  }
  return { merged, toUpload };
}

export function mergeCloudPlaylists(cloudPlaylists: CustomPlaylist[]): {
  merged: CustomPlaylist[];
  toUpload: CustomPlaylist[];
} {
  const local = getPlaylists();
  const byId = new Map<string, CustomPlaylist>();
  const toUpload: CustomPlaylist[] = [];

  for (const c of cloudPlaylists) {
    byId.set(c.id, c);
  }
  for (const l of local) {
    const existing = byId.get(l.id);
    if (!existing || l.updatedAt > existing.updatedAt) {
      byId.set(l.id, l);
      toUpload.push(l);
    }
  }

  const merged = Array.from(byId.values()).sort((a, b) => b.updatedAt - a.updatedAt);
  if (isBrowser()) {
    window.localStorage.setItem(PLAYLISTS_KEY, JSON.stringify(merged));
    emitSync();
  }
  return { merged, toUpload };
}

export function createPlaylist(
  name: string,
  description = ""
): CustomPlaylist | null {
  if (!isBrowser()) return null;
  const trimmed = name.trim();
  if (!trimmed) return null;
  const now = Date.now();
  const playlist: CustomPlaylist = {
    id:
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `pl-${now}-${Math.random().toString(36).slice(2, 8)}`,
    name: trimmed.slice(0, 60),
    description: description.trim().slice(0, 200),
    items: [],
    createdAt: now,
    updatedAt: now,
  };
  const next = [playlist, ...getPlaylists()];
  savePlaylists(next);
  syncPlaylistCloud(playlist);
  return playlist;
}

export function deletePlaylist(playlistId: string): CustomPlaylist[] {
  if (!isBrowser()) return [];
  const next = getPlaylists().filter((pl) => pl.id !== playlistId);
  savePlaylists(next);
  deletePlaylistCloud(playlistId);
  return next;
}

export function toggleItemInPlaylist(
  playlistId: string,
  item: Omit<MyListItem, "addedAt">
): { added: boolean; playlists: CustomPlaylist[] } {
  if (!isBrowser()) return { added: false, playlists: [] };
  let added = false;
  let updatedPlaylist: CustomPlaylist | null = null;
  const playlists = getPlaylists().map((pl) => {
    if (pl.id !== playlistId) return pl;
    const exists = pl.items.some((entry) => entry.key === item.key);
    added = !exists;
    const items = exists
      ? pl.items.filter((entry) => entry.key !== item.key)
      : [{ ...item, addedAt: Date.now() }, ...pl.items];
    updatedPlaylist = {
      ...pl,
      items,
      updatedAt: Date.now(),
    };
    return updatedPlaylist;
  });
  savePlaylists(playlists);
  if (updatedPlaylist) {
    syncPlaylistCloud(updatedPlaylist);
  }
  return { added, playlists };
}

export function getPlaylistsContainingKey(key: string): string[] {
  return getPlaylists()
    .filter((pl) => pl.items.some((item) => item.key === key))
    .map((pl) => pl.id);
}

export function getWatchDiary(): WatchDiaryEntry[] {
  if (!isBrowser()) return [];
  const entries = safeParse<WatchDiaryEntry[]>(
    window.localStorage.getItem(WATCH_DIARY_KEY),
    []
  );
  return [...entries].sort((a, b) => b.updatedAt - a.updatedAt);
}

export function getDiaryEntry(key: string): WatchDiaryEntry | null {
  return getWatchDiary().find((entry) => entry.key === key) || null;
}

export function saveDiaryEntry(
  input: Omit<WatchDiaryEntry, "watchedAt" | "updatedAt"> & {
    watchedAt?: number;
  }
): WatchDiaryEntry[] {
  if (!isBrowser()) return [];
  const now = Date.now();
  const list = getWatchDiary();
  const existing = list.find((e) => e.key === input.key);
  const entry: WatchDiaryEntry = {
    key: input.key,
    id: input.id,
    mediaType: input.mediaType,
    title: input.title,
    posterPath: input.posterPath,
    year: input.year,
    rating: Math.max(1, Math.min(5, Math.round(input.rating))),
    note: input.note.trim().slice(0, 280),
    watchedAt: input.watchedAt ?? existing?.watchedAt ?? now,
    updatedAt: now,
  };
  const next = [entry, ...list.filter((e) => e.key !== input.key)];
  window.localStorage.setItem(WATCH_DIARY_KEY, JSON.stringify(next));
  emitSync();
  syncDiaryCloud(entry);
  return next;
}

export function deleteDiaryEntry(key: string): WatchDiaryEntry[] {
  if (!isBrowser()) return [];
  const next = getWatchDiary().filter((e) => e.key !== key);
  window.localStorage.setItem(WATCH_DIARY_KEY, JSON.stringify(next));
  emitSync();
  deleteDiaryCloud(key);
  return next;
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
  autoplay: true,
  defaultSub: process.env.NEXT_PUBLIC_DEFAULT_SUB || "id",
  locale: "id",
};

export function getUserSettings(): UserSettings {
  if (!isBrowser()) return DEFAULT_SETTINGS;
  const parsed = safeParse<Partial<UserSettings>>(
    window.localStorage.getItem(SETTINGS_KEY),
    {}
  );
  return {
    ...DEFAULT_SETTINGS,
    ...parsed,
    autoplay: parsed.autoplay ?? DEFAULT_SETTINGS.autoplay,
    locale: parsed.locale === "en" ? "en" : "id",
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

const backupPlaylistSchema = z.object({
  id: z.string().min(1).max(80),
  name: z.string().min(1).max(60),
  description: z.string().max(200).default(""),
  items: z.array(backupMyListItemSchema).max(500).default([]),
  createdAt: z.number().default(() => Date.now()),
  updatedAt: z.number().default(() => Date.now()),
});

const backupDiarySchema = z.object({
  key: z.string().min(3).max(80),
  id: z.number().int().positive(),
  mediaType: z.enum(["movie", "tv", "anime"]),
  title: z.string().min(1).max(300),
  posterPath: z.string().nullable(),
  year: z.string().max(10).default(""),
  rating: z.number().int().min(1).max(5),
  note: z.string().max(280).default(""),
  watchedAt: z.number().default(() => Date.now()),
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
  playlists: z.array(backupPlaylistSchema).max(100).default([]),
  watchDiary: z.array(backupDiarySchema).max(1000).default([]),
});

export function exportBackupPayload() {
  return {
    version: 3,
    exportedAt: Date.now(),
    myList: getMyList(),
    continueWatching: getContinueWatching(),
    watchedEpisodes: getWatchedEpisodes(),
    tasteGenres: getTasteGenres(),
    playlists: getPlaylists(),
    watchDiary: getWatchDiary(),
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

  // Merge Custom Playlists by id
  if (data.playlists.length > 0) {
    const playlistMap = new Map<string, CustomPlaylist>();
    for (const pl of getPlaylists()) {
      playlistMap.set(pl.id, pl);
    }
    for (const incoming of data.playlists) {
      const existing = playlistMap.get(incoming.id);
      if (!existing) {
        playlistMap.set(incoming.id, incoming);
      } else {
        const seenKeys = new Set(existing.items.map((i) => i.key));
        const mergedItems = [
          ...existing.items,
          ...incoming.items.filter((i) => !seenKeys.has(i.key)),
        ];
        playlistMap.set(incoming.id, {
          ...existing,
          items: mergedItems,
          updatedAt: Math.max(existing.updatedAt, incoming.updatedAt),
        });
      }
    }
    window.localStorage.setItem(
      PLAYLISTS_KEY,
      JSON.stringify(Array.from(playlistMap.values()))
    );
  }

  // Merge Watch Diary keeping the most recently updated entry per key
  if (data.watchDiary.length > 0) {
    const diaryMap = new Map<string, WatchDiaryEntry>();
    for (const entry of getWatchDiary()) {
      diaryMap.set(entry.key, entry);
    }
    for (const incoming of data.watchDiary) {
      const prev = diaryMap.get(incoming.key);
      if (!prev || incoming.updatedAt > prev.updatedAt) {
        diaryMap.set(incoming.key, incoming);
      }
    }
    window.localStorage.setItem(
      WATCH_DIARY_KEY,
      JSON.stringify(Array.from(diaryMap.values()))
    );
  }

  emitSync();
  return {
    addedMyList: newMyListItems.length,
    addedHistory,
  };
}

const VALID_SERVERS = new Set<PlayerServerId>([
  "vidrift",
  "bingeapi",
  "vidly",
  "embed1337",
  "anikoto_megaplay",
  "anikoto_vidtube",
]);

export function getPreferredServer(mediaType: MediaType): PlayerServerId | null {
  if (!isBrowser()) return null;
  const parsed = safeParse<{ default?: string; anime?: string }>(
    window.localStorage.getItem(PREFERRED_SERVERS_KEY),
    {}
  );
  const candidate = mediaType === "anime" ? parsed.anime : parsed.default;
  if (candidate && VALID_SERVERS.has(candidate as PlayerServerId)) {
    return candidate as PlayerServerId;
  }
  return null;
}

export function savePreferredServer(
  mediaType: MediaType,
  serverId: PlayerServerId
): void {
  if (!isBrowser()) return;
  const parsed = safeParse<{ default?: string; anime?: string }>(
    window.localStorage.getItem(PREFERRED_SERVERS_KEY),
    {}
  );
  if (mediaType === "anime") {
    parsed.anime = serverId;
  } else {
    parsed.default = serverId;
  }
  window.localStorage.setItem(PREFERRED_SERVERS_KEY, JSON.stringify(parsed));
}

const LOCAL_PROFILE_KEY = "xarrstreams_local_profile";
const LOCAL_XP_EVENTS_KEY = "xarrstreams_local_xp_events";

export interface LocalProfileState {
  name: string;
  username: string;
  bio: string;
  xp: number;
  dailyXp: number;
  dailyXpDate: string;
  streakDays: number;
  lastActiveDate: string;
  equippedBadge: string | null;
  equippedBorder: string | null;
  unlockedBadges: string[];
  isPublic: boolean;
}

export interface LocalXpEventItem {
  id: string;
  eventType: string;
  amount: number;
  label: string;
  createdAt: number;
}

export const DEFAULT_LOCAL_PROFILE: LocalProfileState = {
  name: "Guest Viewer",
  username: "guest",
  bio: "",
  xp: 0,
  dailyXp: 0,
  dailyXpDate: "",
  streakDays: 0,
  lastActiveDate: "",
  equippedBadge: null,
  equippedBorder: null,
  unlockedBadges: [],
  isPublic: false,
};

export function computeLocalBadgeStats(
  xp: number,
  streakDays: number,
  existingBadges: string[]
): string[] {
  const myList = getMyList();
  const cw = getContinueWatching();
  const diary = getWatchDiary();
  const playlists = getPlaylists();
  const watchedMap = getWatchedEpisodes();
  const completedEpisodesCount = Object.values(watchedMap).reduce(
    (sum, eps) => sum + eps.length,
    0
  );
  const animeSet = new Set<number>();
  const genreSet = new Set<string>();
  for (const item of myList) {
    if (item.mediaType === "anime") animeSet.add(item.id);
    for (const g of item.genres || []) genreSet.add(g);
  }
  for (const prog of cw) {
    if (prog.mediaType === "anime") animeSet.add(prog.id);
  }

  return evaluateUnlockedBadges({
    xp,
    streakDays,
    watchedCount: cw.length + completedEpisodesCount,
    completedEpisodesCount,
    animeCount: animeSet.size,
    diaryCount: diary.length,
    myListCount: myList.length,
    playlistCount: playlists.length,
    distinctGenreCount: genreSet.size,
    hourOfDay: new Date().getHours(),
    existingBadges,
  });
}

export function getLocalProfile(): LocalProfileState {
  if (!isBrowser()) return DEFAULT_LOCAL_PROFILE;
  const parsed = safeParse<Partial<LocalProfileState>>(
    window.localStorage.getItem(LOCAL_PROFILE_KEY),
    {}
  );
  const merged: LocalProfileState = {
    ...DEFAULT_LOCAL_PROFILE,
    ...parsed,
    unlockedBadges: Array.isArray(parsed.unlockedBadges)
      ? parsed.unlockedBadges
      : [],
  };
  merged.unlockedBadges = computeLocalBadgeStats(
    merged.xp,
    merged.streakDays,
    merged.unlockedBadges
  );
  return merged;
}

export function saveLocalProfile(patch: Partial<LocalProfileState>): LocalProfileState {
  if (!isBrowser()) return DEFAULT_LOCAL_PROFILE;
  const current = getLocalProfile();
  const next: LocalProfileState = {
    ...current,
    ...patch,
  };
  window.localStorage.setItem(LOCAL_PROFILE_KEY, JSON.stringify(next));
  emitSync();
  return next;
}

export function getLocalXpEvents(): LocalXpEventItem[] {
  if (!isBrowser()) return [];
  return safeParse<LocalXpEventItem[]>(
    window.localStorage.getItem(LOCAL_XP_EVENTS_KEY),
    []
  );
}

export function awardLocalXp(
  eventType: Exclude<XpEventType, "streak_bonus">,
  label: string
): {
  profile: LocalProfileState;
  awarded: number;
  streakBonus: number;
  newlyUnlocked: string[];
} {
  if (!isBrowser()) {
    return {
      profile: DEFAULT_LOCAL_PROFILE,
      awarded: 0,
      streakBonus: 0,
      newlyUnlocked: [],
    };
  }
  const current = getLocalProfile();
  const today = getUtcDateString();
  const baseDailyXp = current.dailyXpDate === today ? current.dailyXp : 0;

  let baseAmount = 0;
  if (eventType === "watch_tick") {
    const remaining = Math.max(0, XP_RULES.DAILY_WATCH_CAP - baseDailyXp);
    baseAmount = Math.min(XP_RULES.WATCH_TICK, remaining);
  } else if (eventType === "episode_complete") {
    baseAmount = XP_RULES.EPISODE_COMPLETE;
  } else if (eventType === "movie_complete") {
    baseAmount = XP_RULES.MOVIE_COMPLETE;
  } else if (eventType === "diary_entry") {
    baseAmount = XP_RULES.DIARY_ENTRY;
  }

  const streak = computeStreakUpdate(
    current.lastActiveDate,
    current.streakDays,
    today
  );
  const streakBonus = streak.isNewDay ? XP_RULES.DAILY_STREAK_BONUS : 0;
  const nextXp = current.xp + baseAmount + streakBonus;
  const nextDailyXp =
    eventType === "watch_tick" ? baseDailyXp + baseAmount : baseDailyXp;

  const prevSet = new Set(current.unlockedBadges);
  const nextBadges = computeLocalBadgeStats(
    nextXp,
    streak.streakDays,
    current.unlockedBadges
  );
  const newlyUnlocked = nextBadges.filter((id) => !prevSet.has(id));

  const nextProfile: LocalProfileState = {
    ...current,
    xp: nextXp,
    dailyXp: nextDailyXp,
    dailyXpDate: today,
    streakDays: streak.streakDays,
    lastActiveDate: today,
    unlockedBadges: nextBadges,
  };
  window.localStorage.setItem(LOCAL_PROFILE_KEY, JSON.stringify(nextProfile));

  const events = getLocalXpEvents();
  const now = Date.now();
  if (baseAmount > 0) {
    events.unshift({
      id: `${eventType}:${now}`,
      eventType,
      amount: baseAmount,
      label,
      createdAt: now,
    });
  }
  if (streakBonus > 0) {
    events.unshift({
      id: `streak:${today}:${now}`,
      eventType: "streak_bonus",
      amount: streakBonus,
      label: `Day ${streak.streakDays} Streak`,
      createdAt: now + 1,
    });
  }
  window.localStorage.setItem(
    LOCAL_XP_EVENTS_KEY,
    JSON.stringify(events.slice(0, 30))
  );
  emitSync();

  return {
    profile: nextProfile,
    awarded: baseAmount,
    streakBonus,
    newlyUnlocked,
  };
}

const SUBTITLE_PREFS_KEY = "xarrstreams_subtitle_prefs";
const SUBTITLE_OFFSETS_KEY = "xarrstreams_subtitle_offsets";

export interface StoredSubtitlePrefs {
  size: "sm" | "md" | "lg" | "xl";
  lang: string;
}

const DEFAULT_STORED_SUBTITLE_PREFS: StoredSubtitlePrefs = {
  size: "md",
  lang: "id",
};

export function getSubtitlePrefs(): StoredSubtitlePrefs {
  if (!isBrowser()) return DEFAULT_STORED_SUBTITLE_PREFS;
  const parsed = safeParse<Partial<StoredSubtitlePrefs>>(
    window.localStorage.getItem(SUBTITLE_PREFS_KEY),
    {}
  );
  const validSizes = new Set(["sm", "md", "lg", "xl"]);
  return {
    size:
      parsed.size && validSizes.has(parsed.size)
        ? parsed.size
        : DEFAULT_STORED_SUBTITLE_PREFS.size,
    lang:
      typeof parsed.lang === "string" && parsed.lang.trim()
        ? parsed.lang.trim().toLowerCase()
        : DEFAULT_STORED_SUBTITLE_PREFS.lang,
  };
}

export function saveSubtitlePrefs(prefs: StoredSubtitlePrefs): void {
  if (!isBrowser()) return;
  window.localStorage.setItem(SUBTITLE_PREFS_KEY, JSON.stringify(prefs));
  emitSync();
}

export function getSubtitleOffsetForKey(key: string): number {
  if (!isBrowser()) return 0;
  const map = safeParse<Record<string, number>>(
    window.localStorage.getItem(SUBTITLE_OFFSETS_KEY),
    {}
  );
  const val = Number(map[key]);
  return Number.isFinite(val) ? val : 0;
}

export function saveSubtitleOffsetForKey(key: string, offsetSec: number): void {
  if (!isBrowser()) return;
  const map = safeParse<Record<string, number>>(
    window.localStorage.getItem(SUBTITLE_OFFSETS_KEY),
    {}
  );
  const rounded = Math.round(offsetSec * 10) / 10;
  if (rounded === 0) {
    delete map[key];
  } else {
    map[key] = rounded;
  }
  const keys = Object.keys(map);
  if (keys.length > 60) {
    for (const oldKey of keys.slice(0, keys.length - 60)) {
      delete map[oldKey];
    }
  }
  window.localStorage.setItem(SUBTITLE_OFFSETS_KEY, JSON.stringify(map));
  emitSync();
}
