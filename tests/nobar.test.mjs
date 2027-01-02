import assert from "node:assert/strict";
import test from "node:test";
import * as n from "../src/lib/nobar.ts";
import { createPlayerLink, createProgressReader } from "../src/lib/player-link.ts";
import { parseClientMessage } from "../tanstack/nobar-messages.ts";
import { NobarRoom, routeNobar } from "../tanstack/nobar-room.ts";

const play = { season: 1, episode: 2, playing: true, position: 100 };
const received = { state: { ...play, updatedAt: 1_000 }, serverNow: 6_000, receivedAt: 50_000 };
const guest = (over = {}) =>
  n.guestAction({
    received,
    actual: { ...play, position: 107 },
    now: 52_000,
    lastSeekAt: 0,
    following: true,
    hostOnline: true,
    corrections: 0,
    ...over,
  });

test("posisi dihitung dari jam server, bukan jam perangkat", () => {
  assert.equal(n.targetPosition(received, 52_000), 107);
  const paused = { ...received, state: { ...received.state, playing: false } };
  assert.equal(n.targetPosition(paused, 52_000), 100);
});

test("host mengirim hanya saat ada perubahan", () => {
  assert.equal(n.shouldBroadcast(null, play, 0), true);
  assert.equal(n.shouldBroadcast(received, { ...play, position: 109 }, 52_000), false);
  assert.equal(n.shouldBroadcast(received, { ...play, position: 111 }, 52_000), true);
  assert.equal(n.shouldBroadcast(received, { ...play, position: 107, playing: false }, 52_000), true);
  assert.equal(n.shouldBroadcast(received, { ...play, position: 107, episode: 3 }, 52_000), true);
});

test("host mengirim saat ganti server", () => {
  const at = { ...play, position: 107 };
  assert.equal(n.shouldBroadcast(received, { ...at, server: "bingeapi" }, 52_000), true);
  const sent = n.receivedFromSelf({ ...at, server: "bingeapi" }, 52_000);
  assert.equal(n.shouldBroadcast(sent, { ...at, server: "bingeapi" }, 52_000), false);
});

test("player BingeAPI: perintah dan status", () => {
  const sent = [];
  const link = createPlayerLink("bingeapi", (m) => sent.push(m));
  const read = (event, info = null) => link.read({ source: "bingeapi_player", event, info });
  assert.equal(read("play"), null);
  assert.deepEqual(read("duration", 8348), { playing: true, position: 0, duration: 8348 });
  assert.equal(read("time", 9.7).position, 9.7);
  assert.equal(read("pause").playing, false);
  // Seek saat pause tetap mengirim `time`.
  assert.equal(read("seek", 300).playing, false);
  assert.deepEqual(read("time", 300), { playing: false, position: 300, duration: 8348 });
  assert.equal(link.poll().position, 300);
  assert.equal(read("time", 301).playing, true);
  assert.equal(link.read({ source: "lain", event: "play" }), null);
  link.seek(60);
  assert.deepEqual(sent, [{ source: "bingeapi_player_command", command: "seek", value: 60 }]);
});

test("player Megaplay: toggle hanya dikirim bila perlu", () => {
  let now = 0;
  const sent = [];
  const link = createPlayerLink("anikoto_megaplay", (m) => sent.push(m.cmd), () => now);
  const time = (value) => link.read(JSON.stringify({ channel: "megacloud", event: "time", time: value, duration: 1560 }));
  const ask = (value) => link.read(JSON.stringify({ event: "CURRENT_TIME", time: value, duration: 1560 }));
  assert.equal(link.read(JSON.stringify({ event: "CURRENT_TIME", time: 0, duration: 0 })), null);
  assert.equal(link.read("{"), null);
  assert.equal(ask(0).playing, false);
  time(0.2);
  assert.equal(ask(0.3).playing, true);
  link.play();
  assert.deepEqual(sent, []);
  link.pause();
  now = 1_000;
  link.pause();
  assert.deepEqual(sent, ["PLAY_TOGGLE"]);
  now = 3_000;
  assert.equal(ask(0.4).playing, false);
  link.pause();
  assert.equal(sent.length, 1);
  // Lompatan karena seek bukan tanda video berjalan.
  time(200);
  assert.equal(ask(200).playing, false);
  link.play();
  assert.equal(sent.length, 2);
});

test("posisi Lanjut Tonton terbaca dari pesan tiap player", () => {
  const binge = createProgressReader("bingeapi");
  const say = (event, info = null) => binge({ source: "bingeapi_player", event, info });
  assert.equal(say("time", 906), null);
  assert.equal(say("duration", 8348), null);
  assert.equal(say("time", 907).position, 907);
  assert.equal(say("ended").ended, true);

  const vidly = createProgressReader("vidly");
  const data = { event: "timeupdate", currentTime: 312.4, duration: 1440, mediaType: "tv", season: 2, episode: 3 };
  assert.deepEqual(vidly({ type: "VIDLY_PLAYER_EVENT", data }), {
    position: 312.4, duration: 1440, ended: false, paused: false, season: 2, episode: 3,
  });
  assert.equal(vidly({ type: "VIDLY_PLAYER_EVENT", data: { ...data, event: "pause" } }).paused, true);
  assert.equal(vidly({ type: "SYNC_HISTORY", data }), null);
  assert.equal(vidly({ type: "VIDLY_PLAYER_EVENT" }), null);

  const embed = createProgressReader("embed1337");
  assert.equal(embed({ source: "anigato-embed", type: "time", season: null, episode: 1, time: 7962, duration: 7984 }).position, 7962);

  const mega = createProgressReader("anikoto_megaplay");
  const cloud = (event, time) => mega(JSON.stringify({ channel: "megacloud", event, time, duration: 1560 }));
  assert.equal(cloud("time", 300).position, 300);
  assert.equal(cloud("complete", 1560).ended, true);
  assert.equal(mega(JSON.stringify({ type: "watching-log", currentTime: 300, duration: 1560 })), null);
  assert.equal(mega("{"), null);
});

test("peserta menyesuaikan posisi, play, dan episode", () => {
  assert.deepEqual(guest(), {});
  assert.deepEqual(guest({ actual: { ...play, position: 90 } }), { seek: 107 });
  assert.deepEqual(guest({ actual: { ...play, position: 107, playing: false } }), { playing: true });
  assert.deepEqual(guest({ actual: { ...play, episode: 1 } }), { navigate: { season: 1, episode: 2 } });
});

test("buffering tidak memicu seek berulang", () => {
  assert.deepEqual(guest({ actual: { ...play, position: 90 }, lastSeekAt: 45_000 }), {});
});

test("koneksi lambat dikoreksi makin jarang", () => {
  const behind = { actual: { ...play, position: 90 } };
  assert.deepEqual(guest({ ...behind, lastSeekAt: 37_000, corrections: 1 }), {});
  assert.deepEqual(guest({ ...behind, lastSeekAt: 32_000, corrections: 1 }), { seek: 107 });
  assert.deepEqual(guest({ ...behind, lastSeekAt: -108_000, corrections: 99 }), { seek: 107 });
});

test("peserta bebas memutar saat host pergi dalam keadaan pause", () => {
  const paused = { ...received, state: { ...received.state, playing: false } };
  assert.deepEqual(guest({ received: paused }), { seek: 100, playing: false });
  assert.deepEqual(guest({ received: paused, hostOnline: false }), {});
  assert.deepEqual(guest({ actual: { ...play, position: 90 }, hostOnline: false }), { seek: 107 });
});

test("host tidak mengulang status yang sudah terkirim tapi belum dibalas", () => {
  const sent = n.receivedFromSelf(play, 52_000);
  assert.equal(n.shouldBroadcast(sent, { ...play, position: 102 }, 54_000), false);
  assert.equal(n.shouldBroadcast(sent, { ...play, playing: false }, 52_500), true);
});

test("peserta yang tidak mengikuti host dibiarkan", () => {
  assert.deepEqual(guest({ actual: { ...play, episode: 9, position: 0 }, following: false }), {});
});

test("sambung ulang makin jarang dan tersebar", () => {
  assert.equal(n.reconnectDelay(0, 0), 500);
  assert.equal(n.reconnectDelay(0, 1), 1000);
  assert.equal(n.reconnectDelay(20, 1), 30_000);
});

test("pesan tidak valid ditolak", () => {
  const parse = (v) => parseClientMessage(typeof v === "string" ? v : JSON.stringify(v));
  assert.deepEqual(parse({ type: "chat", text: " hai " }), { type: "chat", text: "hai" });
  for (const bad of [
    "{",
    "x".repeat(2049),
    { type: "chat", text: "  " },
    { type: "chat", text: "a".repeat(301) },
    { type: "join", name: "a".repeat(25) },
    { type: "react", emoji: "<b>" },
    { type: "state", ...play, position: -1 },
    { type: "state", ...play, server: "vidly" },
    { type: "lain" },
  ]) {
    assert.equal(parse(bad), null);
  }
  assert.equal(parseClientMessage(new ArrayBuffer(2)), null);
});

test("kode room", () => {
  assert.equal(n.isRoomCode(n.createRoomCode()), true);
  assert.equal(n.isRoomCode("K7P2QX90"), false);
  assert.equal(n.roomFromHash("#room=K7P2QX9M"), "K7P2QX9M");
  assert.equal(n.roomFromHash("#lain"), null);
});

const TOKEN = "t".repeat(43);
const MEDIA = { mediaType: "tv", id: 1399 };

function makeRoom() {
  const data = new Map();
  const sockets = [];
  const ctx = {
    alarm: null,
    data,
    acceptWebSocket: (ws) => sockets.push(ws),
    getWebSockets: () => sockets.filter((ws) => !ws.closed),
    storage: {
      get: async (key) => structuredClone(data.get(key)),
      put: async (key, value) => void data.set(key, structuredClone(value)),
      deleteAll: async () => data.clear(),
      setAlarm: async (time) => void (ctx.alarm = time),
      deleteAlarm: async () => void (ctx.alarm = null),
    },
  };
  const room = new NobarRoom(ctx);
  const connect = () => {
    let attachment = null;
    const ws = {
      sent: [],
      closed: null,
      send: (text) => ws.sent.push(JSON.parse(text)),
      close: (code) => void (ws.closed ??= code),
      serializeAttachment: (value) => void (attachment = structuredClone(value)),
      deserializeAttachment: () => attachment,
      last: (type) => ws.sent.findLast((message) => message.type === type),
    };
    ctx.acceptWebSocket(ws);
    return ws;
  };
  const say = (ws, message, target = room) => target.webSocketMessage(ws, JSON.stringify(message));
  const join = async (extra = {}) => {
    const ws = connect();
    await say(ws, { type: "join", name: "Dina", ...extra });
    return ws;
  };
  const host = () => join({ name: "Raka", token: TOKEN, create: MEDIA });
  return { ctx, room, connect, say, join, host };
}

test("room: pembuat menjadi host dan token tidak bocor", async () => {
  const r = makeRoom();
  const host = await r.host();
  const guest = await r.join();
  assert.equal(host.last("welcome").role, "host");
  assert.equal(guest.last("welcome").role, "guest");
  assert.deepEqual(guest.last("welcome").media, MEDIA);
  assert.equal(host.last("members").members.length, 2);
  const out = JSON.stringify([host.sent, guest.sent]);
  assert.equal(out.includes(TOKEN), false);
  assert.equal(out.includes(r.ctx.data.get("room").tokenHash), false);
  assert.notEqual(r.ctx.data.get("room").tokenHash, TOKEN);
});

test("room: peserta menerima status terakhir", async () => {
  const r = makeRoom();
  const host = await r.host();
  await r.say(host, { type: "state", ...play, server: "bingeapi" });
  assert.equal(host.last("state").state.position, 100);
  const guest = await r.join();
  assert.equal(guest.last("welcome").state.position, 100);
  assert.equal(guest.last("welcome").state.episode, 2);
  assert.equal(guest.last("welcome").state.server, "bingeapi");
});

test("room: status dari peserta diabaikan", async () => {
  const r = makeRoom();
  const host = await r.host();
  const guest = await r.join();
  await r.say(guest, { type: "state", ...play });
  assert.equal(r.ctx.data.get("room").state, null);
  assert.equal(host.last("state"), undefined);
});

test("room: room yang belum dibuat ditolak", async () => {
  const r = makeRoom();
  assert.equal((await r.join()).closed, 4001);
  assert.equal(r.ctx.data.size, 0);
});

test("room: pesan rusak atau sebelum bergabung memutus koneksi", async () => {
  const r = makeRoom();
  await r.host();
  const early = r.connect();
  await r.say(early, { type: "chat", text: "hai" });
  assert.equal(early.closed, 4002);
  const broken = await r.join();
  await r.room.webSocketMessage(broken, "{");
  assert.equal(broken.closed, 4002);
});

test("room: peserta ke-11 ditolak, host tetap bisa kembali", async () => {
  const r = makeRoom();
  const host = await r.host();
  for (let i = 0; i < 9; i++) assert.equal((await r.join()).closed, null);
  assert.equal((await r.join()).closed, 4003);
  const back = await r.host();
  assert.equal(host.closed, 4006);
  assert.equal(back.last("welcome").role, "host");
});

test("room: tab host baru menggantikan yang lama", async () => {
  const r = makeRoom();
  const old = await r.host();
  const fresh = await r.host();
  await r.room.webSocketClose(old);
  assert.equal(old.closed, 4006);
  assert.equal(fresh.last("members").members.filter((m) => m.role === "host").length, 1);
});

test("room: kode yang sudah dipakai host lain ditolak", async () => {
  const r = makeRoom();
  await r.host();
  assert.equal((await r.join({ token: "x".repeat(43), create: MEDIA })).closed, 4005);
});

test("room: pesan ke-11 dalam 5 detik memutus koneksi", async () => {
  const r = makeRoom();
  const host = await r.host();
  for (let i = 0; i < 9; i++) await r.say(host, { type: "react", emoji: "🔥" });
  assert.equal(host.closed, null);
  await r.say(host, { type: "react", emoji: "🔥" });
  assert.equal(host.closed, 4004);
});

test("room: data tetap ada setelah objek dibuat ulang", async () => {
  const r = makeRoom();
  const host = await r.host();
  const guest = await r.join();
  await r.say(guest, { type: "chat", text: "wkwk" }, new NobarRoom(r.ctx));
  const { name, text } = host.last("chat");
  assert.deepEqual({ name, text }, { name: "Dina", text: "wkwk" });
});

test("room: dihapus 10 menit setelah kosong, tidak saat masih terisi", async () => {
  const r = makeRoom();
  const host = await r.host();
  await r.room.alarm();
  assert.equal(r.ctx.data.size, 1);
  const before = Date.now();
  await r.room.webSocketClose(host);
  assert.ok(r.ctx.alarm >= before + 600_000 && r.ctx.alarm <= Date.now() + 600_000);
  const back = await r.host();
  assert.equal(r.ctx.alarm, null);
  await r.room.webSocketClose(back);
  back.close(1000);
  await r.room.alarm();
  assert.equal(r.ctx.data.size, 0);
});

test("route: memeriksa kode, upgrade, origin, dan batas IP", async () => {
  const rooms = { idFromName: (name) => name, get: () => ({ fetch: async () => new Response("ok") }) };
  const ask = (path, headers = {}) =>
    routeNobar(
      new Request(`https://x.test${path}`, {
        headers: { Upgrade: "websocket", Origin: "https://x.test", "CF-Connecting-IP": "1.1.1.1", ...headers },
      }),
      rooms
    );
  const url = "/api/nobar/K7P2QX9M";
  assert.equal(ask("/watch/movie/1"), null);
  assert.equal((await ask("/api/nobar/abc")).status, 404);
  assert.equal((await ask(url, { Upgrade: "" })).status, 426);
  assert.equal((await ask(url, { Origin: "https://jahat.test" })).status, 403);
  for (let i = 0; i < 20; i++) assert.equal((await ask(url)).status, 200);
  assert.equal((await ask(url)).status, 429);
  assert.equal((await ask(url, { "CF-Connecting-IP": "2.2.2.2" })).status, 200);
});
