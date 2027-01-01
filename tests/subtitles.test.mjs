import test from "node:test";
import assert from "node:assert/strict";
import {
  fetchOpenSubtitlesTracks,
  findActiveCues,
  formatOffsetSec,
  normalizeSubtitleLangCode,
  parseSubtitleText,
  parseTimestampToSeconds,
  rankSubtitleTracks,
} from "../src/lib/subtitles.ts";

test("parseTimestampToSeconds handles SRT comma and VTT dot formats", () => {
  assert.equal(parseTimestampToSeconds("00:01:02,500"), 62.5);
  assert.equal(parseTimestampToSeconds("01:00:00.250"), 3600.25);
  assert.equal(parseTimestampToSeconds("02:10.5"), 130.5);
  assert.equal(parseTimestampToSeconds("invalid"), null);
});

test("parseSubtitleText parses SRT and strips HTML/ASS tags", () => {
  const srt = `1
00:00:01,000 --> 00:00:03,500
<i>Halo dunia</i>
{\\an8}Baris kedua

2
00:00:05,000 --> 00:00:07,000
<font color="#ff0">Apa kabar?</font> &amp; baik`;

  const cues = parseSubtitleText(srt);
  assert.equal(cues.length, 2);
  assert.deepEqual(cues[0], {
    id: 1,
    startTime: 1,
    endTime: 3.5,
    text: "Halo dunia\nBaris kedua",
  });
  assert.equal(cues[1].text, "Apa kabar? & baik");
});

test("parseSubtitleText parses WebVTT and ignores headers and NOTE blocks", () => {
  const vtt = `WEBVTT

NOTE comment block

00:00:10.000 --> 00:00:12.000 align:start
Selamat datang`;

  const cues = parseSubtitleText(vtt);
  assert.equal(cues.length, 1);
  assert.equal(cues[0].startTime, 10);
  assert.equal(cues[0].endTime, 12);
  assert.equal(cues[0].text, "Selamat datang");
});

test("findActiveCues applies VLC-style offset sign convention", () => {
  const cues = parseSubtitleText(`1
00:00:10,000 --> 00:00:12,000
Dialog A`);

  assert.equal(findActiveCues(cues, 11, 0).length, 1);
  // +2s delays subtitle: appears when video is at 12..14s
  assert.equal(findActiveCues(cues, 11, 2).length, 0);
  assert.equal(findActiveCues(cues, 13, 2).length, 1);
  // -2s advances subtitle: appears when video is at 8..10s
  assert.equal(findActiveCues(cues, 9, -2).length, 1);
  assert.equal(findActiveCues(cues, 11.5, -2).length, 0);
});

test("formatOffsetSec and normalizeSubtitleLangCode format cleanly", () => {
  assert.equal(formatOffsetSec(0), "0.0s");
  assert.equal(formatOffsetSec(-0), "0.0s");
  assert.equal(formatOffsetSec(1.5), "+1.5s");
  assert.equal(formatOffsetSec(-0.5), "-0.5s");
  assert.equal(normalizeSubtitleLangCode("ind"), "id");
  assert.equal(normalizeSubtitleLangCode("eng"), "en");
});

test("OpenSubtitles: alamat TV benar, entri rusak dibuang, 429 dianggap gagal", async (t) => {
  let asked;
  const reply = (body, status = 200) =>
    t.mock.method(globalThis, "fetch", async (url) => {
      asked = url;
      return new Response(JSON.stringify(body), { status });
    });
  reply({ subtitles: [{ id: "1", url: "https://a/1", lang: "ind" }, null, { url: "http://a/2", lang: "eng" }] });
  const tracks = await fetchOpenSubtitlesTracks("tv", "tt1", 2, 3);
  assert.equal(asked, "https://opensubtitles-v3.strem.io/subtitles/series/tt1:2:3.json");
  assert.deepEqual(tracks.map((x) => [x.id, x.lang]), [["os-1", "id"]]);

  reply({}, 429);
  await assert.rejects(fetchOpenSubtitlesTracks("movie", "tt1", 1, 1), /429/);
});

test("rankSubtitleTracks: bahasa pilihan dulu, Wyzie sebelum OpenSubtitles", () => {
  const track = (lang, source) => ({ id: lang + source, lang, langLabel: lang, url: "https://a", source });
  const ranked = rankSubtitleTracks(
    [track("fr", "wyzie"), track("id", "opensubtitles"), track("ja", "opensubtitles"), track("id", "wyzie"), track("en", "wyzie")],
    "ja"
  );
  assert.deepEqual(ranked.map((x) => x.id), ["jaopensubtitles", "idwyzie", "idopensubtitles", "enwyzie", "frwyzie"]);
});
