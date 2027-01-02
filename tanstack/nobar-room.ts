import {
  CLOSE,
  isRoomCode,
  LIMITS,
  type ClientMessage,
  type Media,
  type Member,
  type RoomState,
  type ServerMessage,
} from "../src/lib/nobar.ts";
import { checkRateLimit } from "../src/lib/rate-limit.ts";
import { parseClientMessage } from "./nobar-messages.ts";

const EMPTY_ROOM_MS = 10 * 60_000;
/** Termasuk koneksi yang belum mengirim `join`. */
const MAX_SOCKETS = 20;

export interface RoomSocket {
  send(text: string): void;
  close(code?: number, reason?: string): void;
  serializeAttachment(value: unknown): void;
  deserializeAttachment(): unknown;
}

export interface RoomContext {
  acceptWebSocket(ws: RoomSocket): void;
  getWebSockets(): RoomSocket[];
  storage: {
    get<T>(key: string): Promise<T | undefined>;
    put(key: string, value: unknown): Promise<void>;
    deleteAll(): Promise<void>;
    setAlarm(time: number): Promise<void>;
    deleteAlarm(): Promise<void>;
  };
}

export interface RoomNamespace {
  idFromName(name: string): unknown;
  get(id: unknown): { fetch(request: Request): Promise<Response> };
}

interface Room {
  media: Media;
  tokenHash: string;
  state: RoomState | null;
}

declare const WebSocketPair: new () => { 0: unknown; 1: RoomSocket };

async function sha256(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * Satu objek per room. Memakai hibernation: objek bisa dibuang dari memori kapan saja, jadi data room
 * ada di storage dan data peserta menempel di WebSocket-nya.
 */
export class NobarRoom {
  private ctx: RoomContext;
  private recent = new WeakMap<RoomSocket, number[]>();

  constructor(ctx: RoomContext) {
    this.ctx = ctx;
  }

  async fetch(_request: Request): Promise<Response> {
    if (this.ctx.getWebSockets().length >= MAX_SOCKETS) {
      return new Response("Room penuh", { status: 503 });
    }
    const pair = new WebSocketPair();
    this.ctx.acceptWebSocket(pair[1]);
    return new Response(null, { status: 101, webSocket: pair[0] } as ResponseInit);
  }

  async webSocketMessage(ws: RoomSocket, raw: string | ArrayBuffer): Promise<void> {
    if (this.isTooFast(ws)) return this.kick(ws, CLOSE.tooFast);

    const message = parseClientMessage(raw);
    const member = this.member(ws);
    if (!message || (message.type === "join") === Boolean(member)) {
      return this.kick(ws, CLOSE.badMessage);
    }
    if (message.type === "join") return this.join(ws, message);
    if (!member) return;

    if (message.type === "chat") {
      this.broadcast({ type: "chat", from: member.id, name: member.name, text: message.text });
    } else if (message.type === "react") {
      this.broadcast({ type: "react", from: member.id, emoji: message.emoji });
    } else if (member.role === "host") {
      const room = await this.ctx.storage.get<Room>("room");
      if (!room) return;
      const { season, episode, playing, position } = message;
      const now = Date.now();
      const state = { season, episode, playing, position, updatedAt: now };
      await this.ctx.storage.put("room", { ...room, state });
      this.broadcast({ type: "state", state, serverNow: now });
    }
  }

  async webSocketClose(ws: RoomSocket): Promise<void> {
    try {
      ws.close(1000);
    } catch {
      // Sudah tertutup.
    }
    await this.leave(ws);
  }

  async webSocketError(ws: RoomSocket): Promise<void> {
    await this.leave(ws);
  }

  async alarm(): Promise<void> {
    if (this.joined().length === 0) await this.ctx.storage.deleteAll();
  }

  private async join(
    ws: RoomSocket,
    { name, token, create }: Extract<ClientMessage, { type: "join" }>
  ): Promise<void> {
    // Hash dihitung sebelum membaca storage, supaya dua `join` bersamaan tidak saling menimpa.
    const tokenHash = token ? await sha256(token) : null;
    let room = await this.ctx.storage.get<Room>("room");

    if (!room) {
      if (!tokenHash || !create) return this.kick(ws, CLOSE.notFound);
      room = { media: create, tokenHash, state: null };
      await this.ctx.storage.put("room", room);
    }

    const isHost = tokenHash === room.tokenHash;
    if (!isHost && create) return this.kick(ws, CLOSE.codeTaken);
    if (isHost) {
      for (const [other, member] of this.joined()) {
        if (member.role === "host") await this.kick(other, CLOSE.replaced);
      }
    }
    // Satu tempat selalu disisakan untuk host yang sedang terputus.
    const guests = this.joined().filter(([, member]) => member.role === "guest").length;
    if (!isHost && guests >= LIMITS.members - 1) return this.kick(ws, CLOSE.full);

    const self: Member = { id: crypto.randomUUID(), name, role: isHost ? "host" : "guest" };
    ws.serializeAttachment(self);
    await this.ctx.storage.deleteAlarm();
    this.send(ws, {
      type: "welcome",
      id: self.id,
      role: self.role,
      media: room.media,
      members: this.members(),
      state: room.state,
      serverNow: Date.now(),
    });
    this.broadcast({ type: "members", members: this.members() });
  }

  private async leave(ws: RoomSocket): Promise<void> {
    if (!this.member(ws)) return;
    ws.serializeAttachment(null);
    if (this.joined().length === 0) {
      await this.ctx.storage.setAlarm(Date.now() + EMPTY_ROOM_MS);
    } else {
      this.broadcast({ type: "members", members: this.members() });
    }
  }

  private async kick(ws: RoomSocket, code: number): Promise<void> {
    await this.leave(ws);
    ws.close(code);
  }

  private isTooFast(ws: RoomSocket): boolean {
    const now = Date.now();
    const times = (this.recent.get(ws) ?? []).filter((time) => now - time < LIMITS.windowMs);
    times.push(now);
    this.recent.set(ws, times);
    return times.length > LIMITS.messages;
  }

  private member(ws: RoomSocket): Member | null {
    return ws.deserializeAttachment() as Member | null;
  }

  private joined(): [RoomSocket, Member][] {
    return this.ctx.getWebSockets().flatMap((ws) => {
      const member = this.member(ws);
      return member ? [[ws, member] as [RoomSocket, Member]] : [];
    });
  }

  private members(): Member[] {
    return this.joined().map(([, member]) => member);
  }

  private send(ws: RoomSocket, message: ServerMessage): void {
    try {
      ws.send(JSON.stringify(message));
    } catch {
      // Koneksi sedang menutup; webSocketClose yang membereskan.
    }
  }

  private broadcast(message: ServerMessage): void {
    for (const [ws] of this.joined()) this.send(ws, message);
  }
}

/** Meneruskan /api/nobar/:room ke room-nya, atau null bila bukan alamat nobar. */
export function routeNobar(
  request: Request,
  rooms: RoomNamespace
): Response | Promise<Response> | null {
  const url = new URL(request.url);
  if (!url.pathname.startsWith("/api/nobar/")) return null;

  const deny = (status: number, text: string) =>
    new Response(text, { status, headers: { "Cache-Control": "no-store" } });
  const code = url.pathname.slice("/api/nobar/".length);
  if (!isRoomCode(code)) return deny(404, "Not found");
  if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket") return deny(426, "WebSocket only");
  if (request.headers.get("Origin") !== url.origin) return deny(403, "Forbidden");

  const ip = request.headers.get("CF-Connecting-IP") ?? "127.0.0.1";
  if (!checkRateLimit(`nobar:${ip}`, 20).allowed) return deny(429, "Too many requests");
  return rooms.get(rooms.idFromName(code)).fetch(request);
}
