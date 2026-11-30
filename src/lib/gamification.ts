import type { AppLocale } from "@/types/media";

export interface CinemaTier {
  id: string;
  name: string;
  minXp: number;
  color: string;
}

export const CINEMA_TIERS: CinemaTier[] = [
  { id: "bronze-viewer", name: "Bronze Viewer", minXp: 0, color: "#CD7F32" },
  { id: "silver-buff", name: "Silver Buff", minXp: 500, color: "#CBD5E1" },
  { id: "gold-binger", name: "Gold Binger", minXp: 1500, color: "#FACC15" },
  {
    id: "crimson-cinephile",
    name: "Crimson Cinephile",
    minXp: 4000,
    color: "#E11D48",
  },
  { id: "obsidian-otaku", name: "Obsidian Otaku", minXp: 9000, color: "#A855F7" },
  {
    id: "platinum-archivist",
    name: "Platinum Archivist",
    minXp: 18000,
    color: "#38BDF8",
  },
  { id: "cinema-legend", name: "Cinema Legend", minXp: 35000, color: "#F7F4EF" },
];

export const XP_RULES = {
  WATCH_TICK: 15,
  DAILY_WATCH_CAP: 600,
  EPISODE_COMPLETE: 50,
  MOVIE_COMPLETE: 120,
  DIARY_ENTRY: 25,
  DAILY_STREAK_BONUS: 30,
} as const;

export type XpEventType =
  | "watch_tick"
  | "episode_complete"
  | "movie_complete"
  | "diary_entry"
  | "streak_bonus";

export interface AchievementBadge {
  id: string;
  nameId: string;
  nameEn: string;
  descId: string;
  descEn: string;
  accent: string;
}

export const ACHIEVEMENT_BADGES: AchievementBadge[] = [
  {
    id: "first-watch",
    nameId: "Pemutar Perdana",
    nameEn: "First Stream",
    descId: "Tonton atau catat progres video pertamamu.",
    descEn: "Start watching your first title on XarrStreams.",
    accent: "#38BDF8",
  },
  {
    id: "night-owl",
    nameId: "Begadang Sinema",
    nameEn: "Night Owl",
    descId: "Menonton lewat tengah malam hingga pukul 04.59.",
    descEn: "Stream late at night between midnight and 5 AM.",
    accent: "#A855F7",
  },
  {
    id: "binge-starter",
    nameId: "Pemanasan Maraton",
    nameEn: "Binge Starter",
    descId: "Selesaikan minimal 5 episode atau film.",
    descEn: "Complete at least 5 episodes or movies.",
    accent: "#FACC15",
  },
  {
    id: "anime-fanatic",
    nameId: "Penikmat Anime",
    nameEn: "Anime Fanatic",
    descId: "Simpan atau tonton minimal 5 judul anime.",
    descEn: "Watch or save at least 5 anime titles.",
    accent: "#E11D48",
  },
  {
    id: "film-critic",
    nameId: "Kritikus Pribadi",
    nameEn: "Film Critic",
    descId: "Tulis 3 ulasan atau rating di Watch Diary.",
    descEn: "Write 3 ratings or reviews in your Watch Diary.",
    accent: "#F7F4EF",
  },
  {
    id: "curator",
    nameId: "Kurator Daftar",
    nameEn: "Curator",
    descId: "Simpan minimal 10 judul di Daftar Saya.",
    descEn: "Save at least 10 titles to My List.",
    accent: "#34D399",
  },
  {
    id: "playlist-architect",
    nameId: "Arsitek Playlist",
    nameEn: "Playlist Architect",
    descId: "Buat minimal 2 playlist kustom.",
    descEn: "Create at least 2 custom playlists.",
    accent: "#60A5FA",
  },
  {
    id: "streak-7",
    nameId: "Runtun 7 Hari",
    nameEn: "7-Day Streak",
    descId: "Pertahankan Daily Streak menonton selama 7 hari.",
    descEn: "Keep an active watching streak for 7 days.",
    accent: "#FB923C",
  },
  {
    id: "genre-explorer",
    nameId: "Penjelajah Genre",
    nameEn: "Genre Explorer",
    descId: "Koleksi judul dari 5 genre berbeda.",
    descEn: "Collect titles spanning at least 5 distinct genres.",
    accent: "#2DD4BF",
  },
  {
    id: "marathon-runner",
    nameId: "Pelari Maraton",
    nameEn: "Marathon Runner",
    descId: "Kumpulkan minimal 1.500 XP menonton.",
    descEn: "Reach at least 1,500 Watch XP.",
    accent: "#F472B6",
  },
  {
    id: "early-adopter",
    nameId: "Pelopor XarrStreams",
    nameEn: "Early Adopter",
    descId: "Bergabung dan membuat profil XarrStreams.",
    descEn: "Joined and created a XarrStreams profile.",
    accent: "#F7F4EF",
  },
  {
    id: "cinema-veteran",
    nameId: "Veteran Bioskop",
    nameEn: "Cinema Veteran",
    descId: "Kumpulkan minimal 4.000 XP menuju Crimson Cinephile.",
    descEn: "Reach 4,000 Watch XP and Crimson Cinephile tier.",
    accent: "#E11D48",
  },
];

export interface TierProgress {
  level: number;
  tier: CinemaTier;
  nextTier: CinemaTier | null;
  currentTierXp: number;
  nextTierXp: number;
  progressPct: number;
}

export function getTierProgress(xp: number): TierProgress {
  const safeXp = Math.max(0, Math.floor(xp));
  let tierIdx = 0;
  for (let i = 0; i < CINEMA_TIERS.length; i++) {
    if (safeXp >= CINEMA_TIERS[i].minXp) {
      tierIdx = i;
    }
  }
  const tier = CINEMA_TIERS[tierIdx];
  const nextTier = CINEMA_TIERS[tierIdx + 1] ?? null;
  const level = Math.floor(safeXp / 250) + 1;

  if (!nextTier) {
    return {
      level,
      tier,
      nextTier: null,
      currentTierXp: tier.minXp,
      nextTierXp: tier.minXp,
      progressPct: 100,
    };
  }

  const span = Math.max(1, nextTier.minXp - tier.minXp);
  const gained = safeXp - tier.minXp;
  const progressPct = Math.min(100, Math.max(0, Math.round((gained / span) * 100)));

  return {
    level,
    tier,
    nextTier,
    currentTierXp: tier.minXp,
    nextTierXp: nextTier.minXp,
    progressPct,
  };
}

export function getBadgeById(id: string | null | undefined): AchievementBadge | null {
  if (!id) return null;
  return ACHIEVEMENT_BADGES.find((b) => b.id === id) || null;
}

export function getBadgeName(badge: AchievementBadge, locale: AppLocale): string {
  return locale === "id" ? badge.nameId : badge.nameEn;
}

export function getBadgeDesc(badge: AchievementBadge, locale: AppLocale): string {
  return locale === "id" ? badge.descId : badge.descEn;
}

export interface BadgeEvalStats {
  xp: number;
  streakDays: number;
  watchedCount: number;
  completedEpisodesCount: number;
  animeCount: number;
  diaryCount: number;
  myListCount: number;
  playlistCount: number;
  distinctGenreCount: number;
  hourOfDay?: number;
  hasAccount?: boolean;
  existingBadges?: string[];
}

export function evaluateUnlockedBadges(stats: BadgeEvalStats): string[] {
  const unlocked = new Set<string>(stats.existingBadges || []);

  if (stats.watchedCount >= 1 || stats.xp > 0) unlocked.add("first-watch");
  if (
    typeof stats.hourOfDay === "number" &&
    stats.hourOfDay >= 0 &&
    stats.hourOfDay < 5
  ) {
    unlocked.add("night-owl");
  }
  if (stats.completedEpisodesCount >= 5) unlocked.add("binge-starter");
  if (stats.animeCount >= 5) unlocked.add("anime-fanatic");
  if (stats.diaryCount >= 3) unlocked.add("film-critic");
  if (stats.myListCount >= 10) unlocked.add("curator");
  if (stats.playlistCount >= 2) unlocked.add("playlist-architect");
  if (stats.streakDays >= 7) unlocked.add("streak-7");
  if (stats.distinctGenreCount >= 5) unlocked.add("genre-explorer");
  if (stats.xp >= 1500) unlocked.add("marathon-runner");
  if (stats.hasAccount) unlocked.add("early-adopter");
  if (stats.xp >= 4000) unlocked.add("cinema-veteran");

  return Array.from(unlocked);
}

export function getUtcDateString(date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

export function computeStreakUpdate(
  lastActiveDate: string,
  currentStreak: number,
  todayIso: string
): { streakDays: number; isNewDay: boolean } {
  if (!lastActiveDate) {
    return { streakDays: Math.max(1, currentStreak), isNewDay: true };
  }
  if (lastActiveDate === todayIso) {
    return { streakDays: Math.max(1, currentStreak), isNewDay: false };
  }
  const prevMs = Date.parse(`${lastActiveDate}T00:00:00Z`);
  const todayMs = Date.parse(`${todayIso}T00:00:00Z`);
  const diffDays = Math.round((todayMs - prevMs) / 86_400_000);
  if (diffDays === 1) {
    return { streakDays: currentStreak + 1, isNewDay: true };
  }
  return { streakDays: 1, isNewDay: true };
}

export interface AvatarBorder {
  id: string;
  nameId: string;
  nameEn: string;
  unlockId: string;
  unlockEn: string;
  webpUrl: string;
  gifUrl: string;
  staticUrl: string;
  accent: string;
  requiredXp?: number;
  requiredBadgeId?: string;
  adminUnlock?: boolean;
}

export const AVATAR_BORDERS: AvatarBorder[] = [
  {
    id: "bronze-ember",
    nameId: "Bara Perunggu",
    nameEn: "Bronze Ember",
    unlockId: "Terbuka otomatis (Tier Bronze Viewer)",
    unlockEn: "Unlocked by default (Bronze Viewer)",
    webpUrl: "/borders/bronze-ember.webp?v=2",
    gifUrl: "/borders/bronze-ember.gif?v=2",
    staticUrl: "/borders/bronze-ember.png?v=2",
    accent: "#CD7F32",
    requiredXp: 0,
  },
  {
    id: "silver-prism",
    nameId: "Prisma Perak",
    nameEn: "Silver Prism",
    unlockId: "Butuh 500 XP (Silver Buff)",
    unlockEn: "Requires 500 XP (Silver Buff)",
    webpUrl: "/borders/silver-prism.webp?v=2",
    gifUrl: "/borders/silver-prism.gif?v=2",
    staticUrl: "/borders/silver-prism.png?v=2",
    accent: "#CBD5E1",
    requiredXp: 500,
  },
  {
    id: "gold-filmstrip",
    nameId: "Pita Emas",
    nameEn: "Gold Filmstrip",
    unlockId: "Butuh 1.500 XP (Gold Binger)",
    unlockEn: "Requires 1,500 XP (Gold Binger)",
    webpUrl: "/borders/gold-filmstrip.webp?v=2",
    gifUrl: "/borders/gold-filmstrip.gif?v=2",
    staticUrl: "/borders/gold-filmstrip.png?v=2",
    accent: "#FACC15",
    requiredXp: 1500,
  },
  {
    id: "crimson-aura",
    nameId: "Aura Kirmizi",
    nameEn: "Crimson Aura",
    unlockId: "Butuh 4.000 XP (Crimson Cinephile)",
    unlockEn: "Requires 4,000 XP (Crimson Cinephile)",
    webpUrl: "/borders/crimson-aura.webp?v=2",
    gifUrl: "/borders/crimson-aura.gif?v=2",
    staticUrl: "/borders/crimson-aura.png?v=2",
    accent: "#E11D48",
    requiredXp: 4000,
  },
  {
    id: "obsidian-otaku",
    nameId: "Arcana Obsidian",
    nameEn: "Obsidian Otaku",
    unlockId: "Butuh 9.000 XP (Obsidian Otaku)",
    unlockEn: "Requires 9,000 XP (Obsidian Otaku)",
    webpUrl: "/borders/obsidian-otaku.webp?v=2",
    gifUrl: "/borders/obsidian-otaku.gif?v=2",
    staticUrl: "/borders/obsidian-otaku.png?v=2",
    accent: "#A855F7",
    requiredXp: 9000,
  },
  {
    id: "platinum-archivist",
    nameId: "Kristal Platinum",
    nameEn: "Platinum Archivist",
    unlockId: "Butuh 18.000 XP (Platinum Archivist)",
    unlockEn: "Requires 18,000 XP (Platinum Archivist)",
    webpUrl: "/borders/platinum-archivist.webp?v=2",
    gifUrl: "/borders/platinum-archivist.gif?v=2",
    staticUrl: "/borders/platinum-archivist.png?v=2",
    accent: "#38BDF8",
    requiredXp: 18000,
  },
  {
    id: "cinema-legend",
    nameId: "Gerhana Legenda",
    nameEn: "Cinema Legend",
    unlockId: "Butuh 35.000 XP atau Admin",
    unlockEn: "Requires 35,000 XP or Admin",
    webpUrl: "/borders/cinema-legend.webp?v=2",
    gifUrl: "/borders/cinema-legend.gif?v=2",
    staticUrl: "/borders/cinema-legend.png?v=2",
    accent: "#F7F4EF",
    requiredXp: 35000,
    adminUnlock: true,
  },
  {
    id: "sakura-anime",
    nameId: "Kelopak Sakura",
    nameEn: "Sakura Petals",
    unlockId: "Buka Badge Penikmat Anime",
    unlockEn: "Unlock Anime Fanatic badge",
    webpUrl: "/borders/sakura-anime.webp?v=2",
    gifUrl: "/borders/sakura-anime.gif?v=2",
    staticUrl: "/borders/sakura-anime.png?v=2",
    accent: "#F472B6",
    requiredBadgeId: "anime-fanatic",
  },
  {
    id: "midnight-owl",
    nameId: "Bintang Tengah Malam",
    nameEn: "Midnight Owl",
    unlockId: "Buka Badge Begadang Sinema",
    unlockEn: "Unlock Night Owl badge",
    webpUrl: "/borders/midnight-owl.webp?v=2",
    gifUrl: "/borders/midnight-owl.gif?v=2",
    staticUrl: "/borders/midnight-owl.png?v=2",
    accent: "#60A5FA",
    requiredBadgeId: "night-owl",
  },
];

export function getBorderById(id: string | null | undefined): AvatarBorder | null {
  if (!id) return null;
  return AVATAR_BORDERS.find((b) => b.id === id) || null;
}

export function getBorderName(border: AvatarBorder, locale: AppLocale): string {
  return locale === "id" ? border.nameId : border.nameEn;
}

export function getBorderUnlockLabel(
  border: AvatarBorder,
  locale: AppLocale
): string {
  return locale === "id" ? border.unlockId : border.unlockEn;
}

export function isBorderUnlocked(
  border: AvatarBorder,
  stats: { xp: number; unlockedBadges: string[]; isAdmin?: boolean }
): boolean {
  if (border.adminUnlock && stats.isAdmin) return true;
  if (border.requiredBadgeId) {
    return stats.unlockedBadges.includes(border.requiredBadgeId);
  }
  if (typeof border.requiredXp === "number") {
    return stats.xp >= border.requiredXp;
  }
  return false;
}
