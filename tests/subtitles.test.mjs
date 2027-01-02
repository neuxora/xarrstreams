import test from "node:test";
import { matchAnimeEpisode } from "../src/lib/ani-zip.ts";
import assert from "node:assert/strict";
import {
  lastStartedCue,
  fetchAnimeTracks,
  fetchOpenSubtitlesTracks,
  findActiveCues,
  formatOffsetSec,
  normalizeSubtitleLangCode,
  parseSubtitleText,
  parseTimestampToSeconds,
  pickByTiming,
  rankSubtitleTracks,
  translateCues,
  translationOrder,
  translationPart,
} from "../src/lib/subtitles.ts";
import { parseTranslation, translateSubtitle } from "../tanstack/subtitle-translate.ts";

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

test("lastStartedCue: baris terakhir yang sudah dimulai, juga di sela dialog", () => {
  const cues = [1, 5, 9].map((startTime, i) => ({ id: String(i), startTime, endTime: startTime + 2, text: "" }));
  assert.deepEqual([0, 1, 4, 9, 99].map((t) => lastStartedCue(cues, t)), [-1, 0, 0, 2, 2]);
  assert.equal(lastStartedCue([], 5), -1);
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

test("matchAnimeEpisode: musim terpisah, film, dan episode tak dikenal", async (t) => {
  const reply = (body, status = 200) =>
    t.mock.method(globalThis, "fetch", async () => new Response(JSON.stringify(body), { status }));
  reply({
    titles: { en: "Demon Slayer: Swordsmith Village Arc" },
    mappings: { type: "TV", imdb_id: "tt9335498", themoviedb_id: "85937" },
    episodes: { 3: { seasonNumber: 4, episodeNumber: 3, title: { en: "A Sword" } } },
  });
  assert.deepEqual(await matchAnimeEpisode(145139, 3), {
    mediaType: "tv",
    imdbId: "tt9335498",
    tmdbId: 85937,
    season: 4,
    episode: 3,
    episodeTitle: "A Sword",
    title: "Demon Slayer: Swordsmith Village Arc",
  });
  assert.equal(await matchAnimeEpisode(145139, 99), null);

  reply({ mappings: { type: "MOVIE", imdb_id: null, themoviedb_id: 372058 }, episodes: {} });
  const movie = await matchAnimeEpisode(21519, 1);
  assert.deepEqual([movie.mediaType, movie.imdbId, movie.tmdbId], ["movie", null, 372058]);

  reply({}, 404);
  assert.equal(await matchAnimeEpisode(1, 1), null);
  reply({}, 500);
  await assert.rejects(matchAnimeEpisode(1, 1), /500/);
});

test("fetchAnimeTracks: musim dari nama arc, file anime lain dibuang", async (t) => {
  const names = {
    2: ["Farming Life - S02E03", "Demon Slayer S02E03"],
    3: ["[SubsPlease] Kimetsu no Yaiba - Katanakaji no Sato-hen - 03 (1080p)", "Demon Slayer S03E03"],
    4: ["Demon Slayer - S04E03 - A Sword From Over 300 Years Ago", "Demon Slayer S04E03"],
  };
  t.mock.method(globalThis, "fetch", async (url) => {
    const season = url.match(/:(\d+):3\.json/)[1];
    if (!names[season]) return new Response("", { status: 500 });
    return Response.json({
      subtitles: names[season].map((name) => ({ url: "https://a", lang: "eng", id: name, movieReleaseName: name })),
    });
  });
  const pick = async (season, title, episodeTitle) => {
    const titles = ["Demon Slayer", title];
    const found = await fetchAnimeTracks({ imdbId: "tt1", season, episode: 3, titles, episodeTitle });
    return found.map((track) => track.release);
  };
  const sword = "A Sword from Over 300 Years Ago";
  assert.deepEqual(await pick(4, "Kimetsu no Yaiba: Katanakaji no Sato-hen", sword), [...names[3].slice(0, 1), names[4][0], names[3][1]]);
  assert.deepEqual(await pick(3, "Kimetsu no Yaiba", sword), names[4]);
  assert.deepEqual(await pick(4, "Kimetsu no Yaiba"), names[4]);
  assert.deepEqual(await pick(2, "Kimetsu no Yaiba"), ["Demon Slayer S02E03"]);
});

test("pickByTiming: melewati file yang melar, kosong, dan tidak lengkap", () => {
  const file = (count, shift = 0, rate = 1) =>
    Array.from({ length: count }, (_, i) => ({ id: i, startTime: i * 4 * rate + shift, endTime: i * 4 * rate + shift + 2, text: "x" }));
  assert.ok([3, 4].includes(pickByTiming([file(100, 0, 1.04), [], file(15), file(100), file(98, 0.4)])));
  assert.equal(pickByTiming([[], file(10)]), 1);
  assert.equal(pickByTiming([file(10)]), 0);
});

test("translateCues: melanjutkan tanpa mengulang bagian yang selesai", async (t) => {
  const cues = Array.from({ length: 120 }, (_, i) => ({ id: i, startTime: i, endTime: i + 1, text: `t${i}` }));
  const sent = [];
  let broken = true;
  let ready = null;
  t.mock.method(globalThis, "fetch", async (_url, init) => {
    const { lines, film } = JSON.parse(init.body);
    if (film) return ready ? Response.json({ parts: ready }) : Response.json({}, { status: 500 });
    if (broken && lines[0] === "t50") return Response.json({ error: "rate" }, { status: 429 });
    sent.push(lines[0]);
    return Response.json({ lines: lines.map((line) => `id ${line}`) });
  });
  let last;
  const run = (extra) =>
    translateCues({
      cues,
      title: "Film",
      getTimeSec: () => 0,
      signal: new AbortController().signal,
      onPart: (translated, finished) => (last = { translated, finished }),
      ...extra,
    });
  await assert.rejects(run(), /rate/);
  assert.deepEqual(last.finished, [0]);
  broken = false;
  await run(last);
  assert.deepEqual(sent, ["t0", "t50", "t100"]);
  assert.ok(last.translated.every((cue, i) => cue.text === `id t${i}`));

  sent.length = 0;
  await run({ getTimeSec: () => (sent.length === 0 ? 0 : 110) });
  assert.deepEqual(sent, ["t0", "t100", "t50"]);

  // Bagian yang sudah dibuat penonton lain dipakai langsung, hanya sisanya yang diminta.
  sent.length = 0;
  const part = (start) => cues.slice(start, start + 50).map((cue) => `id ${cue.text}`);
  ready = [part(0), null, part(100)];
  await run();
  assert.deepEqual(sent, ["t50"]);
  assert.ok(last.translated.every((cue, i) => cue.text === `id t${i}`));
  sent.length = 0;
  ready = [part(0), part(50), part(100)];
  await run();
  assert.deepEqual([sent, last.finished], [[], [0, 50, 100]]);
});

test("translationOrder: mulai dari bagian yang sedang ditonton", () => {
  const cues = Array.from({ length: 250 }, (_, i) => ({ id: i, startTime: i, endTime: i + 1, text: "x" }));
  assert.deepEqual(translationOrder(cues, 0), [0, 50, 100, 150, 200]);
  assert.deepEqual(translationOrder(cues, 160), [150, 200, 0, 50, 100]);
  assert.deepEqual(translationOrder(cues, 9999), [0, 50, 100, 150, 200]);
});

test("parseTranslation: menerima teks tambahan, menolak nomor yang hilang", () => {
  const answer = '<think>{"1":"x"}</think>\n{"1":"Halo","2":"Apa\\nkabar"}\nSelesai';
  assert.deepEqual(parseTranslation(answer, 2), ["Halo", "Apa\nkabar"]);
  assert.equal(parseTranslation('{"1":"Halo"}', 2), null);
  assert.equal(parseTranslation("maaf", 1), null);
  const broken = String.raw`{"1":"Salahmu\karena","2":"Maaf,\tapi","3":"Kata \"ya\"\nlalu \\ caf\u00e9"}`;
  assert.deepEqual(parseTranslation(broken, 3), ["Salahmu\nkarena", "Maaf,\ntapi", "Kata \"ya\"\nlalu \\ café"]);
});

test("translateSubtitle: cache, batas harian, dan situs lain", async (t) => {
  const store = new Map();
  const bucket = {
    get: async (key) => (store.has(key) ? { text: async () => store.get(key) } : null),
    put: async (key, value) => store.set(key, value),
    list: async ({ prefix, limit }) => ({
      objects: [...store.keys()].filter((key) => key.startsWith(prefix)).slice(0, limit),
    }),
  };
  const env = { ASSET_BACKUP: bucket, NINE_ROUTER_API_KEY: "k", SUBTITLE_AI_MODEL: "m" };
  const ai = t.mock.method(globalThis, "fetch", async () =>
    Response.json({ choices: [{ message: { content: '{"1":"Halo"}' } }] })
  );
  const send = (line, origin = "https://x.test") =>
    translateSubtitle(
      new Request("https://x.test/api/subtitles/translate", {
        method: "POST",
        headers: { Origin: origin },
        body: JSON.stringify({ title: "Film", before: [], lines: [line] }),
      }),
      env
    );

  assert.equal(await translateSubtitle(new Request("https://x.test/"), env), null);
  assert.equal((await send("Hello", "https://lain.test")).status, 403);
  assert.deepEqual(await (await send("Hello")).json(), { lines: ["Halo"] });
  assert.deepEqual(await (await send("Hello")).json(), { lines: ["Halo"] });
  assert.equal(ai.mock.callCount(), 1);
  assert.equal((await send("")).status, 400);

  const day = new Date().toISOString().slice(0, 10);
  for (let i = 0; i < 1000; i++) store.set(`subtitle-quota/${day}/${i}`, "");
  assert.equal((await send("Hello")).status, 200);
  assert.equal((await send("Bye")).status, 429);
  assert.equal(ai.mock.callCount(), 1);
});

test("translateSubtitle: satu film menjadi satu file setelah semua bagian ada", async (t) => {
  const store = new Map();
  let reads = 0;
  const env = {
    ASSET_BACKUP: {
      get: async (key) => (reads++, store.has(key) ? { text: async () => store.get(key) } : null),
      put: async (key, value) => store.set(key, value),
      list: async () => ({ objects: [] }),
    },
    NINE_ROUTER_API_KEY: "k",
    SUBTITLE_AI_MODEL: "m",
  };
  t.mock.method(globalThis, "fetch", async (_url, init) => {
    const { lines } = JSON.parse(JSON.parse(init.body).messages[1].content);
    const answer = Object.fromEntries(Object.entries(lines).map(([n, line]) => [n, `id ${line}`]));
    return Response.json({ choices: [{ message: { content: JSON.stringify(answer) } }] });
  });
  const send = async (body) => {
    const res = await translateSubtitle(
      new Request("https://x.test/api/subtitles/translate", {
        method: "POST",
        headers: { Origin: "https://x.test" },
        body: JSON.stringify(body),
      }),
      env
    );
    return [res.status, await res.json()];
  };
  const film = Array.from({ length: 120 }, (_, i) => `t${i}`);
  const films = () => [...store.keys()].filter((key) => key.includes("/film-")).length;
  const title = " Film ";

  await send({ title, ...translationPart(film, 0) });
  await send({ title, ...translationPart(film, 50) });
  const [, half] = await send({ title, film });
  assert.deepEqual([half.parts[1][0], half.parts[2], films()], ["id t50", null, 0]);

  await send({ title, ...translationPart(film, 100) });
  const [, whole] = await send({ title, film });
  assert.deepEqual(whole.parts.flat(), film.map((line) => `id ${line}`));
  assert.equal(films(), 1);

  reads = 0;
  assert.deepEqual(await send({ title, film }), [200, whole]);
  assert.equal(reads, 1);
  assert.equal((await send({ title, film: [...film, ""] }))[0], 400);
});

test("translateSubtitle: jawaban yang kurang satu nomor dibagi dua, bukan dipakai", async (t) => {
  const sizes = [];
  t.mock.method(globalThis, "fetch", async (_url, init) => {
    const { lines } = JSON.parse(JSON.parse(init.body).messages[1].content);
    const numbers = Object.keys(lines);
    sizes.push(numbers.length);
    if (numbers.length === 4) numbers.pop();
    const answer = Object.fromEntries(numbers.map((n) => [n, `id ${lines[n]}`]));
    return Response.json({ choices: [{ message: { content: JSON.stringify(answer) } }] });
  });
  const res = await translateSubtitle(
    new Request("https://x.test/api/subtitles/translate", {
      method: "POST",
      headers: { Origin: "https://x.test" },
      body: JSON.stringify({ title: "Film", before: [], lines: ["a", "b", "c", "d"] }),
    }),
    {
      ASSET_BACKUP: { get: async () => null, put: async () => {}, list: async () => ({ objects: [] }) },
      NINE_ROUTER_API_KEY: "k",
      SUBTITLE_AI_MODEL: "m",
    }
  );
  assert.deepEqual(await res.json(), { lines: ["id a", "id b", "id c", "id d"] });
  assert.deepEqual(sizes, [4, 2, 2]);
});

test("rankSubtitleTracks: bahasa pilihan dulu, Wyzie sebelum OpenSubtitles", () => {
  const track = (lang, source) => ({ id: lang + source, lang, langLabel: lang, url: "https://a", source });
  const ranked = rankSubtitleTracks(
    [track("fr", "wyzie"), track("id", "opensubtitles"), track("ja", "opensubtitles"), track("id", "wyzie"), track("en", "wyzie")],
    "ja"
  );
  assert.deepEqual(ranked.map((x) => x.id), ["jaopensubtitles", "idwyzie", "idopensubtitles", "enwyzie", "frwyzie"]);
});
