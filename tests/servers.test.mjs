import test from "node:test";
import assert from "node:assert/strict";
import {
  buildServerEmbedUrl,
  getAvailableServers,
  getDefaultServerId,
} from "../src/lib/servers.ts";

test("getDefaultServerId uses VidRift for movies/tv and Megaplay for anime", () => {
  assert.equal(getDefaultServerId("movie"), "vidrift");
  assert.equal(getDefaultServerId("tv"), "vidrift");
  assert.equal(getDefaultServerId("anime"), "anikoto_megaplay");
});

test("getAvailableServers exposes branded XarrStreams labels without leaking source names", () => {
  const forbidden = /(vidrift|bingeapi|vidly|1337|anikoto|megaplay|vidtube)/i;

  const movieServers = getAvailableServers("movie");
  assert.deepEqual(
    movieServers.map((s) => s.label),
    ["XarrStreams 1", "XarrStreams 2", "XarrStreams 3", "XarrStreams 4"]
  );
  assert.deepEqual(
    movieServers.map((s) => s.id),
    ["vidrift", "bingeapi", "vidly", "embed1337"]
  );
  assert.equal(movieServers[0].supportsSandbox, false);

  const animeServers = getAvailableServers("anime");
  assert.deepEqual(
    animeServers.map((s) => s.label),
    [
      "XarrStreams 1",
      "XarrStreams 2",
      "XarrStreams 3",
      "XarrStreams 4",
      "XarrStreams 5",
    ]
  );
  assert.deepEqual(
    animeServers.map((s) => s.id),
    [
      "anikoto_megaplay",
      "vidly",
      "vidrift",
      "embed1337",
      "anikoto_vidtube",
    ]
  );

  for (const s of [...movieServers, ...animeServers]) {
    assert.equal(forbidden.test(s.label), false, `Label leaked provider: ${s.label}`);
  }
});

test("buildServerEmbedUrl generates valid URLs for all four servers", () => {
  const movieVidrift = buildServerEmbedUrl(
    "vidrift",
    { mediaType: "movie", id: 438631 },
    { title: "Dune", brand: "XarrStreams", brandColor: "#E11D48", sub: "id" }
  );
  assert.ok(movieVidrift.startsWith("https://embed.vidrift.net/embed/movie/438631?"));
  assert.match(movieVidrift, /brand=XarrStreams/);
  assert.match(movieVidrift, /fs=parent/);

  const tvVidrift = buildServerEmbedUrl("vidrift", {
    mediaType: "tv",
    id: 1399,
    season: 1,
    episode: 2,
  });
  assert.ok(tvVidrift.startsWith("https://embed.vidrift.net/embed/tv/1399/1/2?"));

  const animeVidriftDub = buildServerEmbedUrl(
    "vidrift",
    { mediaType: "anime", id: 16498, episode: 3 },
    { dub: true }
  );
  assert.ok(
    animeVidriftDub.startsWith("https://embed.vidrift.net/embed/anilist/16498/3?")
  );
  assert.match(animeVidriftDub, /dub=1/);

  const animeBingeFallback = buildServerEmbedUrl("bingeapi", {
    mediaType: "anime",
    id: 16498,
    episode: 1,
  });
  assert.ok(animeBingeFallback.startsWith("https://vidly.pro/anime/16498/1/sub?"));

  const movie1337 = buildServerEmbedUrl("embed1337", {
    mediaType: "movie",
    id: 438631,
  });
  assert.ok(movie1337.startsWith("https://1337embed.wtf/embed/movie/438631?"));

  assert.equal(
    buildServerEmbedUrl("anikoto_megaplay", {
      mediaType: "anime",
      id: 21234,
      episode: 1,
    }),
    ""
  );
  assert.equal(
    buildServerEmbedUrl("anikoto_vidtube", {
      mediaType: "anime",
      id: 21234,
      episode: 1,
    }),
    ""
  );
});
