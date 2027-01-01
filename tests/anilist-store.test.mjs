import assert from "node:assert/strict";
import test from "node:test";
import { isAniListPaused, pauseAniList, readAnswer, saveAnswer, storeKey } from "../src/lib/anilist-store.ts";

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

test("jeda mengikuti X-RateLimit-Reset, atau satu menit bila tidak masuk akal", () => {
  const data = new Map();
  globalThis.window = globalThis;
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v) },
  });
  const real = Date.now;
  const start = real();
  const at = (sec) => (Date.now = () => start + sec * 1000);
  try {
    at(0);
    assert.equal(isAniListPaused(), false);
    pauseAniList(String(Math.floor(start / 1000) + 20));
    at(15);
    assert.equal(isAniListPaused(), true);
    at(22);
    assert.equal(isAniListPaused(), false);

    for (const header of [null, "abc", "1", String(Math.floor(start / 1000) + 9999)]) {
      at(0);
      pauseAniList(header);
      at(59);
      assert.equal(isAniListPaused(), true);
      at(61);
      assert.equal(isAniListPaused(), false);
    }
  } finally {
    Date.now = real;
  }
});
