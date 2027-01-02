/** Aturan nobar yang dipakai browser dan server. Tes mengimpor berkas ini langsung dari Node. */

export const LIMITS = {
  members: 10,
  name: 24,
  chat: 300,
  bytes: 2048,
  messages: 10,
  windowMs: 5_000,
};
export const REACTIONS = ["😂", "😱", "😭", "❤️", "🔥", "👏"] as const;
export const CLOSE = {
  notFound: 4001,
  badMessage: 4002,
  full: 4003,
  tooFast: 4004,
  codeTaken: 4005,
  replaced: 4006,
};
/** Server yang bisa dikendalikan dari halaman. Yang lain hanya melaporkan posisinya. */
export const NOBAR_SERVERS = ["vidrift", "bingeapi", "anikoto_megaplay", "anikoto_vidtube"] as const;
export const SYNC_SEC = 3;
const SEEK_COOLDOWN_MS = 10_000;

export type Role = "host" | "guest";
export type Media = { mediaType: "movie" | "tv" | "anime"; id: number };
export type NobarServer = (typeof NOBAR_SERVERS)[number];
export type Playback = {
  season: number;
  episode: number;
  playing: boolean;
  position: number;
  /** Server host. Potongan video berbeda antar server, jadi peserta memakai yang sama. */
  server?: NobarServer;
};
export type RoomState = Playback & { updatedAt: number };
export type Member = { id: string; name: string; role: Role };

export type ClientMessage =
  | { type: "join"; name: string; token?: string; create?: Media }
  | ({ type: "state" } & Playback)
  | { type: "chat"; text: string }
  | { type: "react"; emoji: (typeof REACTIONS)[number] };

export type ServerMessage =
  | {
      type: "welcome";
      id: string;
      role: Role;
      media: Media;
      members: Member[];
      state: RoomState | null;
      serverNow: number;
    }
  | { type: "state"; state: RoomState; serverNow: number }
  | { type: "members"; members: Member[] }
  | { type: "chat"; from: string; name: string; text: string }
  | { type: "react"; from: string; emoji: string };

/** Status beserta waktu lokal saat diterima. */
export type Received = { state: RoomState; serverNow: number; receivedAt: number };

// 32 huruf, jadi sisa bagi byte acak tetap merata. Tanpa 0, 1, I, dan O yang mirip.
const ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";

export function createRoomCode(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => ALPHABET[b % 32]).join("");
}

export function isRoomCode(value: string): boolean {
  return /^[2-9A-HJ-NP-Z]{8}$/.test(value);
}

export function roomFromHash(hash: string): string | null {
  const room = new URLSearchParams(hash.replace(/^#/, "")).get("room") ?? "";
  return isRoomCode(room) ? room : null;
}

export function isNobarServer(server: string): server is NobarServer {
  return (NOBAR_SERVERS as readonly string[]).includes(server);
}

/** Posisi yang seharusnya sedang diputar, dalam detik. Tidak bergantung pada jam perangkat. */
export function targetPosition({ state, serverNow, receivedAt }: Received, now: number): number {
  if (!state.playing) return state.position;
  return state.position + (serverNow - state.updatedAt + now - receivedAt) / 1000;
}

const sameEpisode = (a: Playback, b: Playback) => a.season === b.season && a.episode === b.episode;

export function shouldBroadcast(last: Received | null, actual: Playback, now: number): boolean {
  return (
    !last ||
    last.state.playing !== actual.playing ||
    last.state.server !== actual.server ||
    !sameEpisode(last.state, actual) ||
    Math.abs(targetPosition(last, now) - actual.position) > SYNC_SEC
  );
}

/** Status yang baru dikirim host, dipakai sampai balasan server datang. */
export function receivedFromSelf(actual: Playback, now: number): Received {
  return { state: { ...actual, updatedAt: now }, serverNow: now, receivedAt: now };
}

/** Tiap seek memicu buffering, jadi jedanya berlipat bila koneksi peserta tetap tertinggal. */
export function seekCooldown(corrections: number): number {
  return SEEK_COOLDOWN_MS * 2 ** Math.min(corrections, 4);
}

export function guestAction({
  received,
  actual,
  now,
  lastSeekAt,
  following,
  hostOnline,
  corrections,
}: {
  received: Received;
  actual: Playback;
  now: number;
  lastSeekAt: number;
  following: boolean;
  hostOnline: boolean;
  /** Jumlah seek berturut-turut yang belum membuat peserta tersinkron. */
  corrections: number;
}): { navigate?: { season: number; episode: number }; seek?: number; playing?: boolean } {
  if (!following) return {};
  const { state } = received;
  if (!sameEpisode(state, actual)) {
    return { navigate: { season: state.season, episode: state.episode } };
  }
  // Tanpa host, tidak ada yang bisa melanjutkan video yang dijeda.
  if (!hostOnline && !state.playing) return {};
  const target = targetPosition(received, now);
  return {
    ...(Math.abs(target - actual.position) > SYNC_SEC &&
      now - lastSeekAt >= seekCooldown(corrections) && { seek: target }),
    ...(state.playing !== actual.playing && { playing: state.playing }),
  };
}

/** Jeda acak supaya semua peserta tidak menyambung ulang bersamaan setelah rilis. */
export function reconnectDelay(attempt: number, random: number): number {
  return Math.min(30_000, 1000 * 2 ** attempt) * (0.5 + random / 2);
}
