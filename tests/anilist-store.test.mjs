import assert from "node:assert/strict";
import test from "node:test";
import { readAnswer, saveAnswer, storeKey } from "../src/lib/anilist-store.ts";

test("storeKey mengabaikan jam tayang tapi membedakan variabel lain", () => {
  const q = "query Hub";
  assert.equal(storeKey(q, { year: 1, start: 5, end: 9 }), storeKey(q, { year: 1, start: 6, end: 10 }));
  assert.notEqual(storeKey(q, { year: 1 }), storeKey(q, { year: 2 }));
});

test("di server tidak menyimpan; di browser menyimpan, kedaluwarsa, dan dibatasi", async () => {
  await saveAnswer("a", 1);
  assert.equal(await readAnswer("a"), null);

  const store = new Map();
  const cache = {
    match: async (url) => store.get(url)?.clone(),
    put: async (url, res) => void store.set(url, res),
    delete: async (url) => store.delete(url),
    keys: async () => [...store.keys()],
  };
  globalThis.window = globalThis;
  globalThis.caches = { open: async () => cache };

  await saveAnswer("a", { x: 1 });
  assert.deepEqual((await readAnswer("a")).data, { x: 1 });

  const now = Date.now;
  Date.now = () => now() + 8 * 86400 * 1000;
  assert.equal(await readAnswer("a"), null);
  Date.now = now;

  for (let i = 0; i < 125; i++) await saveAnswer(`k${i}`, i);
  assert.equal(store.size, 120);
  assert.equal(await readAnswer("a"), null);
  assert.equal((await readAnswer("k124")).data, 124);
});
