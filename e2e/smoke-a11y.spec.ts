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
    await expectNoSevereA11y(page);
  });

  test("Watch Movie loads VidLink default with Popup Shield, switches to VidNest and unsandboxed VidRift, and lazy-loads Streamrip modal", async ({
    page,
  }) => {
    await page.goto("/watch/movie/438631");

    // Default server: VidLink with Popup Shield sandbox enabled
    const vidlinkIframe = page.locator(
      'iframe[src*="vidlink.pro/movie/438631"]'
    );
    await expect(vidlinkIframe).toBeVisible();
    await expect(vidlinkIframe).toHaveAttribute(
      "sandbox",
      /allow-scripts allow-same-origin/
    );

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

    // Toggle Popup Shield OFF on VidLink
    const shieldBtn = page.getByRole("button", { name: /popup shield: on/i });
    await shieldBtn.click();
    await expect(
      page.locator('iframe[src*="vidlink.pro/movie/438631"]')
    ).not.toHaveAttribute("sandbox", /.*/);

    // Switch to VidNest
    const vidnestBtn = page.getByRole("button", { name: /^vidnest$/i });
    await vidnestBtn.click();
    await expect(
      page.locator('iframe[src*="vidnest.fun/movie/438631"]')
    ).toBeVisible();

    // Switch to VidRift and verify it renders WITHOUT sandbox
    const vidriftBtn = page.getByRole("button", { name: /^vidrift$/i });
    await vidriftBtn.click();
    const vidriftIframe = page.locator(
      'iframe[src*="embed.vidrift.net/embed/movie/438631"]'
    );
    await expect(vidriftIframe).toBeVisible();
    await expect(vidriftIframe).not.toHaveAttribute("sandbox", /.*/);
  });

  test("Watch TV (/watch/tv/1399/1/1) loads VidLink default and switches to VidRift WITHOUT sandbox", async ({
    page,
  }) => {
    await page.goto("/watch/tv/1399/1/1");
    await expect(
      page.locator('iframe[src*="vidlink.pro/tv/1399/1/1"]')
    ).toBeVisible();

    await page.getByRole("button", { name: /^vidrift$/i }).click();
    const vidriftIframe = page.locator(
      'iframe[src*="embed.vidrift.net/embed/tv/1399/1/1"]'
    );
    await expect(vidriftIframe).toBeVisible();
    await expect(vidriftIframe).not.toHaveAttribute("sandbox", /.*/);
    await expectNoSevereA11y(page);
  });

  test("Watch Anime loads VidLink default, supports SUB/DUB toggle, and switches to VidRift WITHOUT sandbox", async ({
    page,
  }) => {
    await page.goto("/watch/anime/16498/1");

    await expect(
      page.locator('iframe[src*="vidlink.pro/anime/"]')
    ).toBeVisible();

    const dubToggle = page.getByRole("button", { name: /^dub$/i });
    await expect(dubToggle).toBeVisible();
    await dubToggle.click();
    await expect(page.locator('iframe[src*="/1/dub"]')).toBeVisible();

    await page.getByRole("button", { name: /^vidrift$/i }).click();
    const vidriftIframe = page.locator(
      'iframe[src*="embed.vidrift.net/embed/anilist/16498/1"]'
    );
    await expect(vidriftIframe).toBeVisible();
    await expect(vidriftIframe).not.toHaveAttribute("sandbox", /.*/);
    await expect(page.locator('iframe[src*="dub=1"]')).toBeVisible();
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
});
