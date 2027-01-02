import * as React from "react";
import type { PlayerSync } from "@/components/player/VidRiftPlayer";
import {
  CLOSE,
  createRoomCode,
  guestAction,
  LIMITS,
  receivedFromSelf,
  reconnectDelay,
  roomFromHash,
  seekCooldown,
  shouldBroadcast,
  SYNC_SEC,
  targetPosition,
  type ClientMessage,
  type Media,
  type Member,
  type NobarServer,
  type Playback,
  type Received,
  type Role,
  type ServerMessage,
} from "@/lib/nobar";
import {
  clearNobarSession,
  getNobarHostToken,
  getNobarSession,
  saveNobarHostToken,
  saveNobarSession,
} from "@/lib/nobar-session";
import type { PlaybackReport, PlayerController } from "@/lib/player-link";

export type NobarStatus =
  | "idle"
  | "invited"
  | "connecting"
  | "joined"
  | "reconnecting"
  | "ended";
export type NobarEndReason = "notFound" | "full" | "tooFast" | "replaced" | "error";
export type FeedItem = { key: number; from: string; name: string; text: string };

const END_REASON: Record<number, NobarEndReason> = {
  [CLOSE.notFound]: "notFound",
  [CLOSE.badMessage]: "error",
  [CLOSE.full]: "full",
  [CLOSE.tooFast]: "tooFast",
  [CLOSE.replaced]: "replaced",
};
const MAX_RECONNECTS = 8;
/** Pause dalam rentang ini setelah perintah kita dianggap akibat perintah itu. */
const COMMAND_ECHO_MS = 2_000;
/** Host yang baru kembali mengikuti room dulu, supaya player yang masih di 0:00 tidak menarik semua orang. */
const HOST_CATCH_UP_MS = 15_000;
const END_MARGIN_SEC = 5;

function setRoomHash(room: string | null) {
  const { pathname, search } = window.location;
  // Lewat prototype: router menimpa window.history.replaceState dan akan memuat ulang data halaman.
  History.prototype.replaceState.call(
    window.history,
    window.history.state,
    "",
    `${pathname}${search}${room ? `#room=${room}` : ""}`
  );
}

export function useNobar({
  media,
  season,
  episode,
  server,
  onNavigate,
}: {
  media: Media;
  season: number;
  episode: number;
  server: NobarServer;
  onNavigate(season: number, episode: number): void;
}) {
  const mediaKey = `${media.mediaType}:${media.id}`;
  const at = `${season}:${episode}`;

  const [status, setStatus] = React.useState<NobarStatus>("idle");
  const [endReason, setEndReason] = React.useState<NobarEndReason | null>(null);
  const [room, setRoom] = React.useState<string | null>(null);
  const [self, setSelf] = React.useState<{ id: string; role: Role } | null>(null);
  const [members, setMembers] = React.useState<Member[]>([]);
  const [feed, setFeed] = React.useState<FeedItem[]>([]);
  const [following, setFollowing] = React.useState(true);
  const [clickRequired, setClickRequired] = React.useState(false);
  const [hostServer, setHostServer] = React.useState<NobarServer>();

  const live = React.useRef({
    ws: null as WebSocket | null,
    timer: 0,
    attempt: 0,
    role: null as Role | null,
    members: [] as Member[],
    controller: null as PlayerController | null,
    received: null as Received | null,
    actual: null as PlaybackReport | null,
    following: true,
    welcomed: false,
    catchUp: false,
    catchUpUntil: 0,
    lastSeekAt: 0,
    corrections: 0,
    lastCommandAt: 0,
    lastSentAt: 0,
    playAttempts: 0,
    sentAt: [] as number[],
    feedKey: 0,
  }).current;
  const view = React.useRef({ media, mediaKey, season, episode, at, server, onNavigate });
  view.current = { media, mediaKey, season, episode, at, server, onNavigate };

  const follow = React.useCallback(
    (value: boolean) => {
      live.following = value;
      setFollowing(value);
      const session = getNobarSession();
      if (session) saveNobarSession({ ...session, following: value });
    },
    [live]
  );

  const send = React.useCallback(
    (message: ClientMessage) => {
      if (live.ws?.readyState !== WebSocket.OPEN) return false;
      live.ws.send(JSON.stringify(message));
      return true;
    },
    [live]
  );

  /** Menyamakan player dengan room, atau room dengan player host. */
  const sync = React.useCallback(() => {
    const { received, actual, role } = live;
    if (role === "guest" && live.following && received) setHostServer(received.state.server);
    if (!actual || !role) return;
    const now = Date.now();
    const playback: Playback = {
      season: view.current.season,
      episode: view.current.episode,
      playing: actual.playing,
      position: actual.position,
      server: view.current.server,
    };

    if (role === "host") {
      // Player yang masih memuat melapor 0:00; itu bukan posisi host.
      if (actual.duration === 0 && actual.position === 0) return;
      if (live.catchUp) {
        live.catchUp = false;
        live.catchUpUntil = now + HOST_CATCH_UP_MS;
      }
      const sameEpisode =
        received?.state.season === playback.season && received.state.episode === playback.episode;
      const settled =
        !received ||
        !sameEpisode ||
        !shouldBroadcast(received, { ...playback, server: received.state.server }, now);
      if (settled || now > live.catchUpUntil) {
        live.catchUpUntil = 0;
        if (shouldBroadcast(received, playback, now) && now - live.lastSentAt >= 1_000) {
          if (send({ type: "state", ...playback })) {
            live.lastSentAt = now;
            live.received = receivedFromSelf(playback, now);
          }
        }
        return;
      }
    }

    if (!received) return;
    if (
      now - live.lastSeekAt >= seekCooldown(live.corrections) &&
      Math.abs(targetPosition(received, now) - actual.position) <= SYNC_SEC
    ) {
      live.corrections = 0;
    }
    const action = guestAction({
      received,
      actual: playback,
      now,
      lastSeekAt: live.lastSeekAt,
      following: role === "host" || live.following,
      hostOnline: live.members.some((member) => member.role === "host"),
      corrections: live.corrections,
    });
    if (action.navigate) {
      const { season: nextSeason, episode: nextEpisode } = action.navigate;
      const session = getNobarSession();
      if (session) saveNobarSession({ ...session, at: `${nextSeason}:${nextEpisode}` });
      view.current.onNavigate(nextSeason, nextEpisode);
      return;
    }
    // Di ujung video, perintah play akan mengulang dari awal.
    if (actual.duration > 0 && actual.position >= actual.duration - END_MARGIN_SEC) {
      if (action.seek === undefined || action.seek >= actual.duration - END_MARGIN_SEC) return;
    }
    if (action.seek !== undefined) {
      live.lastSeekAt = now;
      live.corrections += 1;
      live.lastCommandAt = now;
      live.controller?.seek(action.seek);
    }
    if (action.playing === true) {
      live.lastCommandAt = now;
      live.playAttempts += 1;
      if (live.playAttempts > 3) setClickRequired(true);
      live.controller?.play();
    } else if (action.playing === false) {
      live.lastCommandAt = now;
      live.controller?.pause();
    }
  }, [live, send]);

  const disconnect = React.useCallback(() => {
    window.clearTimeout(live.timer);
    const { ws } = live;
    live.ws = null;
    live.role = null;
    live.received = null;
    ws?.close();
  }, [live]);

  const end = React.useCallback(
    (reason: NobarEndReason) => {
      disconnect();
      clearNobarSession();
      setSelf(null);
      setEndReason(reason);
      setStatus("ended");
    },
    [disconnect]
  );

  const connect = React.useCallback(
    (code: string, name: string) => {
      disconnect();
      const { media: target, mediaKey: key } = view.current;
      const token = getNobarHostToken(code) ?? undefined;
      const url = new URL(`/api/nobar/${code}`, window.location.href);
      url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
      url.hash = "";
      const ws = new WebSocket(url);
      live.ws = ws;
      setRoom(code);
      setEndReason(null);

      ws.onopen = () => send({ type: "join", name, ...(token && { token, create: target }) });

      ws.onmessage = (event) => {
        if (live.ws !== ws) return;
        const message = JSON.parse(event.data as string) as ServerMessage;
        const now = Date.now();
        if (message.type === "welcome") {
          if (`${message.media.mediaType}:${message.media.id}` !== key) return end("notFound");
          live.attempt = 0;
          live.role = message.role;
          live.members = message.members;
          live.received = message.state && {
            state: message.state,
            serverNow: message.serverNow,
            receivedAt: now,
          };
          // Hanya untuk player yang baru dimuat. Saat koneksi putus sebentar, player host tetap acuannya.
          live.catchUp = !live.welcomed && message.state !== null;
          live.welcomed = true;
          live.lastSeekAt = 0;
          const session = getNobarSession();
          saveNobarSession({
            room: code,
            mediaKey: key,
            name,
            at: session?.room === code ? session.at : view.current.at,
            following: live.following,
          });
          setSelf({ id: message.id, role: message.role });
          setMembers(message.members);
          setStatus("joined");
          sync();
        } else if (message.type === "state") {
          live.received = { state: message.state, serverNow: message.serverNow, receivedAt: now };
          if (live.role === "guest") {
            live.lastSeekAt = 0;
            live.corrections = 0;
            sync();
          }
        } else if (message.type === "members") {
          live.members = message.members;
          setMembers(message.members);
        } else {
          const text = message.type === "chat" ? message.text : message.emoji;
          const sender =
            message.type === "chat"
              ? message.name
              : (live.members.find((member) => member.id === message.from)?.name ?? "");
          const item = { key: live.feedKey++, from: message.from, name: sender, text };
          setFeed((items) => [...items.slice(-99), item]);
        }
      };

      ws.onclose = ({ code: closeCode }) => {
        if (live.ws !== ws) return;
        if (closeCode === CLOSE.codeTaken) {
          const fresh = createRoomCode();
          saveNobarHostToken(fresh);
          connect(fresh, name);
          return;
        }
        const reason = END_REASON[closeCode];
        if (reason) return end(reason);
        if (live.attempt >= MAX_RECONNECTS) return end("error");
        setStatus((current) => (current === "joined" ? "reconnecting" : current));
        live.timer = window.setTimeout(
          () => connect(code, name),
          reconnectDelay(live.attempt++, Math.random())
        );
      };
    },
    [disconnect, end, live, send, sync]
  );

  const start = React.useCallback(
    (code: string, name: string) => {
      const clean = name.trim().slice(0, LIMITS.name);
      if (!clean) return;
      live.attempt = 0;
      live.actual = null;
      clearNobarSession();
      follow(true);
      setHostServer(undefined);
      setFeed([]);
      setStatus("connecting");
      connect(code, clean);
    },
    [connect, follow, live]
  );

  const create = React.useCallback(
    (name: string) => {
      const code = createRoomCode();
      saveNobarHostToken(code);
      start(code, name);
    },
    [start]
  );

  // Refresh dan pindah season memasang ulang komponen ini, jadi sesi yang masih ada disambung lagi.
  React.useEffect(() => {
    const invited = roomFromHash(window.location.hash);
    const session = getNobarSession();
    if (session?.mediaKey === mediaKey && (!invited || invited === session.room)) {
      follow(session.following);
      setStatus("connecting");
      connect(session.room, session.name);
    } else if (invited) {
      setRoom(invited);
      setStatus("invited");
    }
    return disconnect;
  }, [connect, disconnect, follow, mediaKey]);

  const active = status === "connecting" || status === "joined" || status === "reconnecting";

  React.useEffect(() => {
    if (!active || !room) return;
    if (roomFromHash(window.location.hash) !== room) setRoomHash(room);

    // Episode yang bukan tujuan host berarti peserta pindah sendiri.
    const session = getNobarSession();
    if (session && session.at !== at) {
      saveNobarSession({ ...session, at });
      if (live.role !== "host" && !getNobarHostToken(room)) follow(false);
    }
    live.lastSeekAt = 0;
    live.corrections = 0;
    live.playAttempts = 0;
    live.actual = null;
    // Player baru mulai dari 0:00, jadi host mengejar posisi room dulu sebelum mengirim statusnya.
    live.catchUp = live.received !== null;
  }, [active, at, follow, live, room, server]);

  const isGuest = self?.role === "guest";
  const playerSync = React.useMemo<PlayerSync | undefined>(
    () =>
      active
        ? {
            isGuest,
            server: isGuest ? hostServer : undefined,
            onReady: (controller) => {
              live.controller = controller;
            },
            onPlayback: (next) => {
              const before = live.actual;
              live.actual = next;
              if (next.playing) {
                live.playAttempts = 0;
                setClickRequired(false);
              }
              const pausedByViewer =
                before?.playing &&
                !next.playing &&
                !next.pauseUncertain &&
                live.role === "guest" &&
                live.received?.state.playing &&
                Date.now() - live.lastCommandAt > COMMAND_ECHO_MS &&
                !(next.duration > 0 && next.position >= next.duration - END_MARGIN_SEC);
              if (pausedByViewer) follow(false);
              sync();
            },
            onClickRequired: () => setClickRequired(true),
          }
        : undefined,
    [active, follow, hostServer, isGuest, live, sync]
  );

  /** false bila terlalu cepat, sebelum server memutus koneksi. */
  const sendSocial = React.useCallback(
    (message: ClientMessage) => {
      const now = Date.now();
      live.sentAt = live.sentAt.filter((time) => now - time < LIMITS.windowMs);
      if (live.sentAt.length >= LIMITS.messages - 5 || !send(message)) return false;
      live.sentAt.push(now);
      return true;
    },
    [live, send]
  );

  return {
    status,
    endReason,
    role: self?.role ?? null,
    selfId: self?.id ?? null,
    members,
    feed,
    following,
    clickRequired,
    inviteUrl: room && active ? `${window.location.origin}${window.location.pathname}#room=${room}` : null,
    playerSync,
    create,
    join: (name: string) => {
      if (room) start(room, name);
    },
    leave: () => {
      disconnect();
      clearNobarSession();
      setRoomHash(null);
      setRoom(null);
      setSelf(null);
      setStatus("idle");
    },
    followHost: () => {
      follow(true);
      live.lastSeekAt = 0;
      sync();
    },
    sendChat: (text: string) => sendSocial({ type: "chat", text }),
    react: (emoji: Extract<ClientMessage, { type: "react" }>["emoji"]) =>
      sendSocial({ type: "react", emoji }),
  };
}
