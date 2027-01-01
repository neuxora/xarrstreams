import assert from "node:assert/strict";
import test from "node:test";
import { cacheAge, withEdgeCache } from "../tanstack/edge-cache.ts";

test("cacheAge: header CDN menang, no-store dan max-age=0 tidak disimpan", () => {
  const age = (init) => cacheAge(new Headers(init));
  assert.deepEqual(
    age({
      "Cache-Control": "public, max-age=0",
      "Cloudflare-CDN-Cache-Control": "public, max-age=60, stale-while-revalidate=10",
    }),
    { fresh: 60, stale: 10 }
  );
  assert.deepEqual(age({ "Cache-Control": "public, max-age=5, s-maxage=30" }), { fresh: 30, stale: 0 });
  for (const value of ["no-store", "public, max-age=0", "private, max-age=60"]) {
    assert.equal(age({ "Cache-Control": value }), null);
  }
  assert.equal(age({}), null);
});

test("withEdgeCache: MISS, HIT, STALE, dan kunci terpisah", async () => {
  const store = new Map();
  globalThis.caches = {
    default: {
      match: async (key) => store.get(key)?.clone(),
      put: async (key, value) => void store.set(key, value),
    },
  };
  let runs = 0;
  let status = 200;
  const get = async (url, { version = "v1", ...init } = {}) => {
    const pending = [];
    const res = await withEdgeCache(new Request(url, init), version, (p) => pending.push(p), () => {
      runs += 1;
      return new Response(`isi ${runs}`, {
        status,
        headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=600" },
      });
    });
    const body = await res.text();
    await Promise.all(pending);
    return [res.headers.get("X-Edge-Cache"), body, res.headers.get("Cache-Control")];
  };
  const cc = "public, s-maxage=60, stale-while-revalidate=600";
  const url = "https://x.test/a";

  assert.deepEqual(await get(url), ["MISS", "isi 1", cc]);
  assert.deepEqual(await get(url), ["HIT", "isi 1", cc]);
  assert.equal((await get(`${url}?q=1`))[0], "MISS");
  assert.equal((await get(url, { version: "v2" }))[0], "MISS");
  assert.equal((await get(url, { headers: { "x-tsr-serverfn": "true" } }))[0], "MISS");
  assert.equal((await get(url, { method: "POST" }))[0], null);

  const now = Date.now;
  Date.now = () => now() + 61_000;
  const before = runs;
  assert.deepEqual(await get(url), ["STALE", "isi 1", cc]);
  assert.equal(runs, before + 1);
  assert.deepEqual(await get(url), ["HIT", `isi ${runs}`, cc]);
  Date.now = now;

  status = 500;
  assert.equal((await get("https://x.test/gagal"))[0], "MISS");
  assert.equal((await get("https://x.test/gagal"))[0], "MISS");
});
