import assert from "node:assert/strict";
import test from "node:test";
import { backupAsset } from "../tanstack/asset-backup.ts";

const ask = (path, bucket) => backupAsset(new Request(`https://x.test${path}`), bucket);

test("backupAsset: ambil dari R2, 404 tidak disimpan, kunci lain tidak bisa dibaca", async () => {
  const asked = [];
  const bucket = {
    get: async (key) => {
      asked.push(key);
      return key === "assets/a-1.js" ? { body: new Response("isi").body } : null;
    },
  };
  assert.equal(await ask("/movies", bucket), null);

  const hit = await ask("/assets/a-1.js", bucket);
  assert.equal(await hit.text(), "isi");
  assert.match(hit.headers.get("Content-Type"), /javascript/);

  const miss = await ask("/assets/b-2.css", bucket);
  assert.equal(miss.status, 404);
  assert.equal(miss.headers.get("Cache-Control"), "no-store");

  assert.equal((await ask("/assets/x/rahasia.js", bucket)).status, 404);
  assert.equal((await ask("/assets/data.json", bucket)).status, 404);
  assert.deepEqual(asked, ["assets/a-1.js", "assets/b-2.css"]);

  assert.equal((await ask("/assets/a-1.js", undefined)).status, 404);
  assert.equal((await ask("/assets/a-1.js", { get: () => Promise.reject(new Error("R2")) })).status, 404);
});
