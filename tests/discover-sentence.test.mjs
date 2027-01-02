import assert from "node:assert/strict";
import test from "node:test";
import {
  genreForScope,
  listHeading,
  sentenceParts,
} from "../src/lib/discover-sentence.ts";

const read = (locale, scope) =>
  sentenceParts(locale, scope)
    .map(({ text, slot }) => (slot ? `[${slot}]` : text))
    .join("");

test("kalimat mengikuti urutan kata tiap bahasa", () => {
  assert.equal(read("id", "movie"), "Saya mau nonton [type] [genre] dari [country] yang [sort].");
  assert.equal(read("en", "tv"), "I want to watch [genre] [type] from [country] that are [sort].");
  assert.equal(read("id", "anime"), "Saya mau nonton [type] yang [sort].");
});

test("genre ikut pindah saat jenis berganti, atau dilepas bila tidak ada", () => {
  assert.equal(genreForScope("28", "tv"), "10759");
  assert.equal(genreForScope("10765", "movie"), "878");
  assert.equal(genreForScope("35", "tv"), "35");
  assert.equal(genreForScope("27", "tv"), "all");
  assert.equal(genreForScope("27", "anime"), "27");
});

test("judul daftar melewati kata yang tidak dipilih", () => {
  assert.equal(listHeading("id", { type: "film" }), "Semua film");
  assert.equal(
    listHeading("en", { type: "movies", genre: "horror", country: "Japan" }),
    "All horror movies from Japan"
  );
});
