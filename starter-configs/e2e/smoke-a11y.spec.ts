import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

async function expectNoSevereA11y(page: import("@playwright/test").Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
    .analyze();
  const severe = results.violations.filter((v) =>
    ["critical", "serious"].includes(v.impact || "")
  );
  expect(severe).toEqual([]);
}

test.describe("XarrStreams Smoke, Integration & Accessibility Audit", () => {
  test("Home renders cleanly with zero critical/serious a11y violations", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(/XarrStreams/i);
    await expectNoSevereA11y(page);
  });

  test("Anime Hub (/anime) renders cleanly with zero severe a11y violations", async ({ page }) => {
    await page.goto("/anime");
    await expect(page).toHaveTitle(/XarrStreams/i);
    await expectNoSevereA11y(page);
  });

  test("Watch Movie loads VidRift iframe WITHOUT sandbox and lazy-loads Streamrip modal", async ({ page }) => {
    await page.goto("/watch/movie/438631");

    const vidriftIframe = page.locator('iframe[src*="embed.vidrift.net/embed/movie/438631"]');
    await expect(vidriftIframe).toBeVisible();
    await expect(vidriftIframe).not.toHaveAttribute("sandbox", /.*/);

    // Streamrip iframe must NOT exist before clicking Download
    await expect(page.locator('iframe[src*="streamrip.fun"]')).toHaveCount(0);

    const downloadBtn = page.getByRole("button", { name: /download/i });
    await expect(downloadBtn).toBeVisible();
    await downloadBtn.click();

    const streamripIframe = page.locator('iframe[src*="streamrip.fun/movie/438631"]');
    await expect(streamripIframe).toBeVisible();
  });

  test("Watch Anime loads AniList VidRift embed and supports SUB/DUB toggle", async ({ page }) => {
    await page.goto("/watch/anime/16498/1");

    const vidriftIframe = page.locator('iframe[src*="embed.vidrift.net/embed/anilist/16498/1"]');
    await expect(vidriftIframe).toBeVisible();
    await expect(vidriftIframe).not.toHaveAttribute("sandbox", /.*/);

    const dubToggle = page.getByRole("button", { name: /dub/i });
    if (await dubToggle.isVisible()) {
      await dubToggle.click();
      await expect(page.locator('iframe[src*="dub=1"]')).toBeVisible();
    }
  });

  test("My List (/my-list) renders without hydration or a11y errors", async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    await page.goto("/my-list");
    await expect(page).toHaveTitle(/XarrStreams/i);
    await expectNoSevereA11y(page);

    const hydrationErrors = consoleErrors.filter((e) =>
      /hydration|did not match/i.test(e)
    );
    expect(hydrationErrors).toEqual([]);
  });
});
