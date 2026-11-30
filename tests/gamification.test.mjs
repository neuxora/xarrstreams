import test from "node:test";
import assert from "node:assert/strict";
import {
  AVATAR_BORDERS,
  computeStreakUpdate,
  evaluateUnlockedBadges,
  getTierProgress,
  isBorderUnlocked,
} from "../src/lib/gamification.ts";

test("getTierProgress resolves exact boundaries and clamps negative XP", () => {
  const neg = getTierProgress(-100);
  assert.equal(neg.level, 1);
  assert.equal(neg.tier.id, "bronze-viewer");
  assert.equal(neg.nextTier?.id, "silver-buff");

  const justBelowSilver = getTierProgress(499);
  assert.equal(justBelowSilver.tier.id, "bronze-viewer");
  assert.equal(justBelowSilver.progressPct, 100);

  const silver = getTierProgress(500);
  assert.equal(silver.level, 3);
  assert.equal(silver.tier.id, "silver-buff");
  assert.equal(silver.nextTier?.id, "gold-binger");

  const gold = getTierProgress(1500);
  assert.equal(gold.tier.id, "gold-binger");

  const legend = getTierProgress(35000);
  assert.equal(legend.tier.id, "cinema-legend");
  assert.equal(legend.nextTier, null);
  assert.equal(legend.progressPct, 100);
});

test("computeStreakUpdate handles initial, same day, consecutive day, and reset", () => {
  assert.deepEqual(computeStreakUpdate("", 0, "2026-11-30"), {
    streakDays: 1,
    isNewDay: true,
  });

  assert.deepEqual(computeStreakUpdate("2026-11-30", 4, "2026-11-30"), {
    streakDays: 4,
    isNewDay: false,
  });

  assert.deepEqual(computeStreakUpdate("2026-11-29", 4, "2026-11-30"), {
    streakDays: 5,
    isNewDay: true,
  });

  assert.deepEqual(computeStreakUpdate("2026-11-27", 9, "2026-11-30"), {
    streakDays: 1,
    isNewDay: true,
  });
});

test("evaluateUnlockedBadges unlocks threshold, night owl, and account badges", () => {
  const lateNight = evaluateUnlockedBadges({
    xp: 4000,
    streakDays: 7,
    watchedCount: 5,
    completedEpisodesCount: 5,
    animeCount: 5,
    diaryCount: 3,
    myListCount: 10,
    playlistCount: 2,
    distinctGenreCount: 5,
    hourOfDay: 2,
    hasAccount: true,
    existingBadges: [],
  });

  for (const expected of [
    "first-watch",
    "night-owl",
    "binge-starter",
    "anime-fanatic",
    "film-critic",
    "curator",
    "playlist-architect",
    "streak-7",
    "genre-explorer",
    "marathon-runner",
    "early-adopter",
    "cinema-veteran",
  ]) {
    assert.ok(lateNight.includes(expected), `Expected badge ${expected}`);
  }

  const daytime = evaluateUnlockedBadges({
    xp: 0,
    streakDays: 1,
    watchedCount: 0,
    completedEpisodesCount: 0,
    animeCount: 0,
    diaryCount: 0,
    myListCount: 0,
    playlistCount: 0,
    distinctGenreCount: 0,
    hourOfDay: 14,
    hasAccount: false,
    existingBadges: [],
  });
  assert.deepEqual(daytime, []);
});

test("isBorderUnlocked enforces XP, badge, and admin overrides with complete border URLs", () => {
  assert.equal(AVATAR_BORDERS.length, 9);
  for (const border of AVATAR_BORDERS) {
    assert.match(border.webpUrl, /^\/borders\/.+\.webp\?v=2$/);
    assert.match(border.gifUrl, /^\/borders\/.+\.gif\?v=2$/);
    assert.match(border.staticUrl, /^\/borders\/.+\.png\?v=2$/);
  }

  const cinemaLegend = AVATAR_BORDERS.find((b) => b.id === "cinema-legend");
  assert.ok(cinemaLegend);
  assert.equal(
    isBorderUnlocked(cinemaLegend, { xp: 100, unlockedBadges: [], isAdmin: false }),
    false
  );
  assert.equal(
    isBorderUnlocked(cinemaLegend, { xp: 100, unlockedBadges: [], isAdmin: true }),
    true
  );

  const sakura = AVATAR_BORDERS.find((b) => b.id === "sakura-anime");
  assert.ok(sakura);
  assert.equal(
    isBorderUnlocked(sakura, { xp: 10000, unlockedBadges: [] }),
    false
  );
  assert.equal(
    isBorderUnlocked(sakura, { xp: 0, unlockedBadges: ["anime-fanatic"] }),
    true
  );
});
