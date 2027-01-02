import type { PlayerServerId } from "@/lib/servers";

export interface PlayerController {
  play(): void;
  pause(): void;
  seek(seconds: number): void;
}

export interface PlaybackReport {
  playing: boolean;
  position: number;
  duration: number;
  /** Player tidak membedakan pause dari buffering. */
  pauseUncertain?: boolean;
}

/** Kontrol nobar untuk player selain VidRift. Hasil null berarti belum ada status yang bisa dipakai. */
export interface PlayerLink extends PlayerController {
  read(data: unknown): PlaybackReport | null;
  poll(): PlaybackReport | null;
}

/** Posisi yang dicatat ke Lanjut Tonton. */
export interface PlayerProgress {
  position: number;
  duration: number;
  ended: boolean;
  paused?: boolean;
  season?: number;
  episode?: number;
}

/** Jeda antarlaporan waktu, diukur di player-nya. Server lain melapor tiap detik atau lebih sering. */
const REPORT_GAP_SEC: Partial<Record<PlayerServerId, number>> = { vidly: 10, embed1337: 5 };

export const reportGapSec = (serverId: PlayerServerId) => REPORT_GAP_SEC[serverId] ?? 1;

type Post = (message: Record<string, unknown>) => void;

/** Lompatan lebih besar dari ini berarti seek, bukan video yang berjalan. */
const MAX_STEP_SEC = 3;
const MOVING_MS = 1_500;
const TOGGLE_GUARD_MS = 2_500;

const isStep = (from: number, to: number) => to > from && to - from < MAX_STEP_SEC;

function parseMessage(data: unknown): Record<string, unknown> | null {
  if (typeof data !== "string") return data as Record<string, unknown> | null;
  try {
    return JSON.parse(data);
  } catch {
    return null;
  }
}

function bingeLink(post: Post): PlayerLink {
  const command = (name: string, value?: number) =>
    post({ source: "bingeapi_player_command", command: name, value });
  const state: PlaybackReport = { playing: false, position: 0, duration: 0 };
  // Perintah sebelum durasi diketahui diabaikan oleh player.
  const report = () => (state.duration > 0 ? { ...state } : null);

  return {
    play: () => command("play"),
    pause: () => command("pause"),
    seek: (seconds) => command("seek", seconds),
    poll: report,
    read(data) {
      const message = data as { source?: string; event?: string; info?: unknown } | null;
      if (message?.source !== "bingeapi_player") return null;
      const value = Number(message.info) || 0;
      if (message.event === "play") state.playing = true;
      else if (message.event === "pause" || message.event === "ended") state.playing = false;
      else if (message.event === "duration") state.duration = value;
      else if (message.event === "seek") state.position = value;
      else if (message.event === "time") {
        state.playing ||= isStep(state.position, value);
        state.position = value;
      } else return null;
      return report();
    },
  };
}

/** Megaplay dan Vidtube hanya punya PLAY_TOGGLE, jadi status putar dibaca dari gerak waktunya. */
function megaLink(post: Post, now: () => number): PlayerLink {
  let position = 0;
  let movedAt = -Infinity;
  let toggledAt = -Infinity;
  const moving = () => now() - movedAt < MOVING_MS;
  const setPlaying = (wanted: boolean) => {
    if (moving() === wanted || now() - toggledAt < TOGGLE_GUARD_MS) return;
    toggledAt = now();
    post({ cmd: "PLAY_TOGGLE" });
  };

  return {
    play: () => setPlaying(true),
    pause: () => setPlaying(false),
    seek: (seconds) => post({ cmd: "SEEK", value: seconds }),
    poll() {
      post({ cmd: "GET_TIME" });
      return null;
    },
    read(data) {
      const message = parseMessage(data);
      if (message?.event !== "time" && message?.event !== "CURRENT_TIME") return null;
      const time = Number(message.time) || 0;
      if (message.event === "time" && isStep(position, time)) movedAt = now();
      position = time;
      const duration = Number(message.duration) || 0;
      if (message.event === "time" || duration <= 0) return null;
      return { playing: moving(), position, duration, pauseUncertain: true };
    },
  };
}

export function createPlayerLink(
  serverId: PlayerServerId,
  post: Post,
  now: () => number = Date.now
): PlayerLink | null {
  if (serverId === "bingeapi") return bingeLink(post);
  if (serverId === "anikoto_megaplay" || serverId === "anikoto_vidtube") return megaLink(post, now);
  return null;
}

/** Pembaca posisi untuk player selain VidRift. Buat satu per iframe, karena BingeAPI mengirim durasi terpisah. */
export function createProgressReader(
  serverId: PlayerServerId
): (data: unknown) => PlayerProgress | null {
  let position = 0;
  let duration = 0;
  return (data) => {
    let message = parseMessage(data);
    let ended = false;
    let paused = false;
    if (serverId === "bingeapi") {
      if (message?.source !== "bingeapi_player") return null;
      if (message.event === "duration") duration = Number(message.info) || 0;
      if (message.event === "time") position = Number(message.info) || 0;
      else if (message.event === "ended") ended = true;
      else return null;
    } else if (serverId === "vidly") {
      if (message?.type !== "VIDLY_PLAYER_EVENT") return null;
      message = parseMessage(message.data);
      position = Number(message?.currentTime) || 0;
      duration = Number(message?.duration) || 0;
      ended = message?.event === "ended";
      paused = message?.event === "pause";
    } else {
      if (serverId === "embed1337") {
        if (message?.source !== "anigato-embed" || message.type !== "time") return null;
      } else {
        if (message?.channel !== "megacloud") return null;
        ended = message.event === "complete";
        if (!ended && message.event !== "time") return null;
      }
      position = Number(message.time) || 0;
      duration = Number(message.duration) || 0;
    }
    if (position <= 0 || duration <= 0) return null;
    return {
      position,
      duration,
      ended,
      paused,
      season: Number(message?.season) || undefined,
      episode: Number(message?.episode) || undefined,
    };
  };
}
