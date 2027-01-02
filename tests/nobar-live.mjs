// Menguji nobar lewat WebSocket sungguhan: node tests/nobar-live.mjs http://localhost:3000
import assert from "node:assert/strict";
import { createRoomCode } from "../src/lib/nobar.ts";

const base = new URL(process.argv[2] ?? "http://localhost:3000");
const code = createRoomCode();
const token = crypto.randomUUID() + crypto.randomUUID();
const create = { mediaType: "movie", id: 550 };

function connect(message, room = code) {
  const url = new URL(`/api/nobar/${room}`, base);
  url.protocol = base.protocol === "https:" ? "wss:" : "ws:";
  const ws = new WebSocket(url, { headers: { Origin: base.origin } });
  const inbox = [];
  const waiting = [];
  ws.onmessage = (event) => {
    inbox.push(JSON.parse(event.data));
    waiting.forEach((check) => check());
  };
  ws.onopen = () => ws.send(JSON.stringify({ type: "join", ...message }));
  return {
    say: (data) => ws.send(JSON.stringify(data)),
    close: () => ws.close(),
    closed: new Promise((resolve) => (ws.onclose = (event) => resolve(event.code))),
    next: (type) =>
      new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error(`Tidak ada pesan ${type}`)), 10_000);
        const check = () => {
          const index = inbox.findIndex((item) => item.type === type);
          if (index < 0) return;
          clearTimeout(timer);
          resolve(inbox.splice(index, 1)[0]);
        };
        waiting.push(check);
        check();
      }),
  };
}

const host = connect({ name: "Raka", token, create });
assert.equal((await host.next("welcome")).role, "host");
const guest = connect({ name: "Dina" });
assert.equal((await guest.next("welcome")).role, "guest");

host.say({ type: "state", season: 1, episode: 1, playing: true, position: 42 });
assert.equal((await guest.next("state")).state.position, 42);
guest.say({ type: "chat", text: "halo" });
assert.equal((await host.next("chat")).text, "halo");

const back = connect({ name: "Raka", token, create });
const welcome = await back.next("welcome");
assert.equal(welcome.role, "host");
assert.equal(welcome.state.position, 42);
assert.equal(await host.closed, 4006);
assert.equal(await connect({ name: "Dina" }, createRoomCode()).closed, 4001);

guest.close();
back.close();
await Promise.all([guest.closed, back.closed]);
console.log("OK");
process.exit(0);
