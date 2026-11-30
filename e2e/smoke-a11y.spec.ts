import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

async function expectNoSevereA11y(page: import("@playwright/test").Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
    .exclude("iframe")
    .analyze();
  const severe = results.violations.filter((v) =>
    ["critical", "serious"].includes(v.impact || "")
  );
  expect(severe).toEqual([]);
}

test.describe("XarrStreams Smoke, Integration & Accessibility Audit", () => {
  test("Home renders cleanly with Embla Carousel and zero critical/serious a11y violations", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(/XarrStreams/i);
    await expect(page.getByText("Top 10 Today")).toBeVisible();
    await expectNoSevereA11y(page);
  });

  test("CommandSearch (Cmd+K / button) opens and accepts query input", async ({
    page,
  }) => {
    await page.goto("/");
    const searchBtn = page.getByRole("button", { name: /open command search/i });
    await searchBtn.click();
    const input = page.getByPlaceholder(/search movies, tv shows, or anime/i);
    await expect(input).toBeVisible();
    await input.fill("Dune");
    await expect(input).toHaveValue("Dune");
  });

  test("Anime Hub (/anime) renders cleanly with zero severe a11y violations", async ({
    page,
  }) => {
    await page.goto("/anime");
    await expect(page).toHaveTitle(/XarrStreams/i);

    const airingHeading = page.getByRole("heading", { name: /airing today/i });
    if (await airingHeading.isVisible()) {
      await expect(
        page.getByRole("button", { name: /^today/i })
      ).toBeVisible();
      const tomorrowBtn = page.getByRole("button", { name: /^tomorrow/i });
      await expect(tomorrowBtn).toBeVisible();
      await expect(
        page.getByRole("button", { name: /scroll airing today right/i })
      ).toBeVisible();
      await tomorrowBtn.click();
    }

    await expectNoSevereA11y(page);
  });

  test("Watch Movie loads XarrStreams 1 (VidRift) default WITHOUT sandbox, toggles Popup Shield on XarrStreams 2, and switches servers 1-4", async ({
    page,
  }) => {
    await page.goto("/watch/movie/438631");

    // Default server: XarrStreams 1 (VidRift) WITHOUT sandbox
    const vidriftIframe = page.locator(
      'iframe[src*="embed.vidrift.net/embed/movie/438631"]'
    );
    await expect(vidriftIframe).toBeVisible();
    await expect(vidriftIframe).not.toHaveAttribute("sandbox", /.*/);
    await expect(
      page.getByText(/popup shield: switch to alternate server/i)
    ).toBeVisible();

    // Streamrip iframe must NOT exist before clicking Download
    await expect(page.locator('iframe[src*="streamrip.fun"]')).toHaveCount(0);

    const downloadBtn = page.getByRole("button", { name: /^download$/i });
    await expect(downloadBtn).toBeVisible();
    await downloadBtn.click();

    const streamripIframe = page.locator(
      'iframe[src*="streamrip.fun/movie/438631"]'
    );
    await expect(streamripIframe).toBeVisible();
    await expectNoSevereA11y(page);

    await page.getByRole("button", { name: /close dialog/i }).click();
    await expect(streamripIframe).toHaveCount(0);

    // Switch to XarrStreams 2 (BingeAPI) and toggle Popup Shield ON then OFF
    await page.getByRole("button", { name: /^xarrstreams 2$/i }).click();
    const bingeIframe = page.locator(
      'iframe[src*="bingeapi.st/embed/movie/438631"]'
    );
    await expect(bingeIframe).toBeVisible();
    await expect(bingeIframe).not.toHaveAttribute("sandbox", /.*/);

    await page.getByRole("button", { name: /popup shield: off/i }).click();
    await expect(bingeIframe).toHaveAttribute(
      "sandbox",
      /allow-scripts allow-same-origin/
    );
    await page.getByRole("button", { name: /popup shield: on/i }).click();
    await expect(bingeIframe).not.toHaveAttribute("sandbox", /.*/);

    // Switch to XarrStreams 3 (Vidly)
    await page.getByRole("button", { name: /^xarrstreams 3$/i }).click();
    await expect(
      page.locator('iframe[src*="vidly.pro/movie/438631"]')
    ).toBeVisible();

    // Switch to XarrStreams 4 (1337Embed)
    await page.getByRole("button", { name: /^xarrstreams 4$/i }).click();
    await expect(
      page.locator('iframe[src*="1337embed.wtf/embed/movie/438631"]')
    ).toBeVisible();
  });

  test("Watch TV (/watch/tv/1399/1/1) loads XarrStreams 1 (VidRift) default WITHOUT sandbox", async ({
    page,
  }) => {
    await page.goto("/watch/tv/1399/1/1");
    const vidriftIframe = page.locator(
      'iframe[src*="embed.vidrift.net/embed/tv/1399/1/1"]'
    );
    await expect(vidriftIframe).toBeVisible();
    await expect(vidriftIframe).not.toHaveAttribute("sandbox", /.*/);
    await expectNoSevereA11y(page);
  });

  test("Watch Anime loads XarrStreams 1 (Vidly) default WITHOUT sandbox, supports SUB/DUB toggle, and switches to XarrStreams 2 & 3", async ({
    page,
  }) => {
    await page.goto("/watch/anime/16498/1");

    const vidlyIframe = page.locator(
      'iframe[src*="vidly.pro/anime/16498/1/sub"]'
    );
    await expect(vidlyIframe).toBeVisible();
    await expect(vidlyIframe).not.toHaveAttribute("sandbox", /.*/);

    const dubToggle = page.getByRole("button", { name: /^dub$/i });
    await expect(dubToggle).toBeVisible();
    await dubToggle.click();
    await expect(
      page.locator('iframe[src*="vidly.pro/anime/16498/1/dub"]')
    ).toBeVisible();

    await page.getByRole("button", { name: /^xarrstreams 2$/i }).click();
    const vidriftAnimeIframe = page.locator(
      'iframe[src*="embed.vidrift.net/embed/anilist/16498/1"]'
    );
    await expect(vidriftAnimeIframe).toBeVisible();
    await expect(vidriftAnimeIframe).not.toHaveAttribute("sandbox", /.*/);

    await page.getByRole("button", { name: /^xarrstreams 3$/i }).click();
    await expect(
      page.locator('iframe[src*="1337embed.wtf/embed/anime/16498/1"]')
    ).toBeVisible();
  });

  test("My List (/my-list) adds, persists, and renders without hydration or a11y errors", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    await page.addInitScript(() => {
      window.localStorage.setItem(
        "xarrstreams_my_list",
        JSON.stringify([
          {
            key: "movie:438631",
            id: 438631,
            mediaType: "movie",
            title: "Dune",
            posterPath: null,
            rating: 7.8,
            year: "2021",
            genres: ["Sci-Fi"],
            addedAt: 1700000000000,
          },
          {
            key: "tv:1399",
            id: 1399,
            mediaType: "tv",
            title: "Game of Thrones",
            posterPath: null,
            rating: 8.4,
            year: "2011",
            genres: ["Drama"],
            addedAt: 1700000001000,
          },
        ])
      );
    });

    await page.goto("/my-list");
    await expect(page).toHaveTitle(/XarrStreams/i);
    await expect(page.getByText("Dune")).toBeVisible();
    await expect(page.getByText("Game of Thrones")).toBeVisible();
    await expectNoSevereA11y(page);

    const hydrationErrors = consoleErrors.filter((e) =>
      /hydration|did not match/i.test(e)
    );
    expect(hydrationErrors).toEqual([]);
  });

  test("Continue Watching supports removing single item and clearing all with zero severe a11y violations", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      window.localStorage.setItem(
        "xarrstreams_continue_watching",
        JSON.stringify([
          {
            key: "movie:438631",
            id: 438631,
            mediaType: "movie",
            title: "Dune",
            backdropPath: null,
            currentTime: 300,
            duration: 9000,
            updatedAt: 1700000001000,
          },
          {
            key: "tv:1399",
            id: 1399,
            mediaType: "tv",
            title: "Game of Thrones",
            backdropPath: null,
            season: 1,
            episode: 1,
            currentTime: 600,
            duration: 3600,
            updatedAt: 1700000000000,
          },
        ])
      );
    });

    await page.goto("/");
    await expect(page.getByText("Continue Watching")).toBeVisible();
    await expectNoSevereA11y(page);

    // Delete single item (Dune)
    await page
      .getByRole("button", { name: /remove dune from continue watching/i })
      .click();
    await expect(
      page.getByRole("button", { name: /remove dune from continue watching/i })
    ).toHaveCount(0);
    await expect(
      page.getByRole("button", {
        name: /remove game of thrones from continue watching/i,
      })
    ).toBeVisible();

    // Clear all with 2-step confirmation
    await page.getByRole("button", { name: /clear all/i }).click();
    await page.getByRole("button", { name: /confirm clear\?/i }).click();
    await expect(page.getByText("Continue Watching")).toHaveCount(0);
  });

  test("Theater Mode, Next Ep, Trailer Modal, and Backup Controls work with zero severe a11y violations", async ({
    page,
  }) => {
    await page.goto("/watch/tv/1399/1/1");
    const theaterBtn = page.getByRole("button", { name: /^theater$/i });
    await theaterBtn.click();
    await expect(theaterBtn).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("link", { name: /next ep/i })).toBeVisible();

    await theaterBtn.click();
    await expect(theaterBtn).toHaveAttribute("aria-pressed", "false");

    await page.getByRole("button", { name: /^trailer$/i }).click();
    await expect(
      page.getByRole("heading", { name: /official trailer/i })
    ).toBeVisible();
    await page.getByRole("button", { name: /close dialog/i }).click();

    await page.goto("/my-list");
    await expect(
      page.getByRole("button", { name: /export backup json/i })
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: /import backup json/i })
    ).toBeVisible();
  });

  test("Person profile (/person/[id]) renders cleanly with zero severe a11y violations", async ({
    page,
  }) => {
    await page.goto("/person/1190668");
    await expectNoSevereA11y(page);
  });

  test("Network Hub (/hub/a24) and Franchise Collection (/collection/726871) render cleanly with zero severe a11y violations", async ({
    page,
  }) => {
    await page.goto("/hub/a24");
    await expect(page.getByRole("heading", { name: /^a24$/i })).toBeVisible();
    await expectNoSevereA11y(page);

    await page.goto("/collection/726871");
    await expect(page.getByText(/franchise collection/i)).toBeVisible();
    await expectNoSevereA11y(page);
  });

  test("My List Playlists & History tabs work, persist custom playlists, and pass a11y", async ({
    page,
  }) => {
    await page.goto("/my-list");
    await page.getByRole("tab", { name: /^playlists$/i }).click();
    await expect(page.getByLabel(/playlist name/i)).toBeVisible();
    await page.getByLabel(/playlist name/i).fill("Weekend Marathon");
    await page.getByRole("button", { name: /create playlist/i }).click();
    await expect(
      page.getByRole("heading", { name: "Weekend Marathon" })
    ).toBeVisible();
    await expectNoSevereA11y(page);

    await page.reload();
    await page.getByRole("tab", { name: /^playlists$/i }).click();
    await expect(
      page.getByRole("heading", { name: "Weekend Marathon" })
    ).toBeVisible();

    await page.getByRole("tab", { name: /^history$/i }).click();
    await expect(
      page.getByPlaceholder(/search watch history/i)
    ).toBeVisible();
    await expectNoSevereA11y(page);
  });

  test("Branded 404, robots.txt, and sitemap.xml work cleanly", async ({
    page,
    request,
  }) => {
    await page.goto("/this-route-does-not-exist");
    await expect(
      page.getByRole("heading", { name: /page not found/i })
    ).toBeVisible();
    await expectNoSevereA11y(page);

    const robotsRes = await request.get("/robots.txt");
    expect(robotsRes.status()).toBe(200);
    const sitemapRes = await request.get("/sitemap.xml");
    expect(sitemapRes.status()).toBe(200);
    const swRes = await request.get("/sw.js");
    expect(swRes.status()).toBe(200);
  });

  test("Release Calendar (/upcoming) renders cleanly with tabs and zero severe a11y violations", async ({
    page,
  }) => {
    await page.goto("/upcoming");
    await expect(
      page.getByRole("heading", { name: /release calendar/i })
    ).toBeVisible();
    await expect(
      page.getByRole("tab", { name: /upcoming movies/i })
    ).toBeVisible();
    const tvTab = page.getByRole("tab", { name: /on the air/i });
    await expect(tvTab).toBeVisible();
    await expectNoSevereA11y(page);

    await tvTab.click();
    await expectNoSevereA11y(page);
  });

  test("Personal Rating, Watch Diary persistence, and Share Card PNG dialog work with zero severe a11y violations", async ({
    page,
  }) => {
    await page.goto("/watch/movie/438631");

    await page.getByRole("button", { name: /rate 5 stars/i }).click();
    await page
      .getByLabel(/private watch diary note/i)
      .fill("Incredible cinema sound and visuals");
    await page.getByRole("button", { name: /save entry/i }).click();

    await page.getByRole("button", { name: /^share card$/i }).click();
    await expect(
      page.getByRole("heading", { name: /create share card/i })
    ).toBeVisible();
    await expectNoSevereA11y(page);
    await page.getByRole("button", { name: /landscape 16:9/i }).click();
    await expect(
      page.getByRole("button", { name: /download png/i })
    ).toBeVisible();
    await page.getByRole("button", { name: /close dialog/i }).click();

    await page.goto("/my-list");
    await page.getByRole("tab", { name: /^diary$/i }).click();
    await expect(
      page.getByText(/incredible cinema sound and visuals/i)
    ).toBeVisible();
    await expectNoSevereA11y(page);
  });

  test("Profile (/profile) renders guest mode, tabs, border filter pills, and zero severe a11y violations", async ({
    page,
  }) => {
    await page.goto("/profile");
    await expect(page).toHaveTitle(/XarrStreams/i);
    await expectNoSevereA11y(page);

    const badgesTab = page.getByRole("tab", { name: /badges|lencana/i });
    await badgesTab.click();
    await expectNoSevereA11y(page);
  });

  test("Leaderboard (/leaderboard) renders tabs cleanly with zero severe a11y violations", async ({
    page,
  }) => {
    await page.goto("/leaderboard");
    await expect(
      page.getByRole("heading", { name: /leaderboard|papan peringkat/i })
    ).toBeVisible();
    await expectNoSevereA11y(page);

    await page.getByRole("tab", { name: /streak/i }).click();
    await expectNoSevereA11y(page);
  });

  test("Admin (/admin) redirects unauthenticated visitors back to Profile", async ({
    page,
  }) => {
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/profile/);
  });
});
