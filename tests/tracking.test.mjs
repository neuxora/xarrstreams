import assert from "node:assert/strict";
import test from "node:test";
import { stripTracking } from "../tanstack/tracking.ts";

const B = "https://x.test";

test("membuang parameter pelacak dan mempertahankan sisanya apa adanya", () => {
  assert.equal(stripTracking(`${B}/?fbclid=abc`), `${B}/`);
  assert.equal(
    stripTracking(`${B}/movies?genre=28&utm_source=ig&sort=vote_average.desc&UTM_Medium=x`),
    `${B}/movies?genre=28&sort=vote_average.desc`
  );
  assert.equal(stripTracking(`${B}/api/search?q=a%20b+c&gclid=1`), `${B}/api/search?q=a%20b+c`);
});

test("tidak me-redirect URL tanpa pelacak", () => {
  for (const path of ["/", "/movies?genre=28", "/api/search?q=utm_source", "/?fbclidx=1"]) {
    assert.equal(stripTracking(B + path), null);
  }
});
