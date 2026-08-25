import { test, expect, type Page } from "@playwright/test";
import { killServiceWorkerForE2e, waitForQaReady } from "./helpers";

/**
 * Community seed loop — handoff → witness → alternate timeline.
 */

async function seedSpectacleShare(
  page: Page,
  organ: "coin" | "clock" | "spiral",
): Promise<void> {
  await page.goto("/?mode=islands&skipIntro=1");
  await waitForQaReady(page);

  await page.evaluate(async (organArg) => {
    await window.__QA__!.seedSignatureLoop("spectacle_ready", organArg);
  }, organ);

  const skip3d = page.getByTestId("harbor-skip-3d");
  if (await skip3d.isVisible({ timeout: 4_000 }).catch(() => false)) {
    await skip3d.click({ force: true });
  }

  const spectacle = page.getByTestId("scar-spectacle");
  await expect(spectacle).toBeVisible({ timeout: 20_000 });
  if (await spectacle.isVisible()) {
    await spectacle.click({ timeout: 2_000 }).catch(() => {});
  }

  const share = page.getByTestId("harbor-felt-share");
  await expect(share).toBeVisible({ timeout: 12_000 });
  await expect(page.getByTestId("community-social-prompt")).toContainText(
    "What would you have done",
  );
  await expect(page.getByTestId("community-handoff")).toBeVisible();
  await expect(page.getByTestId("talk-battle-screen")).toHaveCount(0);
}

async function runHandoffAlternate(
  page: Page,
  opts: { alternateTestId: string; compareText: RegExp | string },
): Promise<void> {
  await page.getByTestId("community-handoff").click({ force: true });
  await expect(page.getByTestId("harbor-felt-witness-name")).toBeVisible({ timeout: 8_000 });

  await page.getByTestId("harbor-felt-witness-name").fill("Parent");
  await page.getByTestId("harbor-felt-witness-caution").evaluate((el) => {
    (el as HTMLButtonElement).click();
  });

  await expect(page.getByTestId("community-alternate-pick")).toBeVisible({ timeout: 12_000 });
  await expect(page.getByTestId(opts.alternateTestId)).toBeVisible({ timeout: 8_000 });
  await page.getByTestId(opts.alternateTestId).evaluate((el) => {
    (el as HTMLButtonElement).click();
  });

  await expect(page.getByTestId("community-alternate-compare")).toBeVisible({ timeout: 10_000 });
  await expect(page.getByTestId("community-alternate-compare")).toContainText(opts.compareText);
}

test.describe("Community seed loop", () => {
  test.setTimeout(90_000);

  test.beforeEach(async ({ page }) => {
    await killServiceWorkerForE2e(page);
    await page.addInitScript(() => {
      localStorage.setItem(
        "kv_user-profile",
        JSON.stringify({
          name: "QA Voyager",
          level: 1,
          xp: 0,
          totalCoins: 40,
          gamesCompleted: 0,
          achievements: [],
          currentStreak: 0,
          skillsUnlocked: [],
          preferredMode: null,
          archetype: { primary: "navigator", secondary: "strategist", completedQuiz: true },
          preferences: { difficulty: "adaptive", gameTypes: [], playTime: "medium" },
        }),
      );
    });
  });

  test("spectacle → share → handoff → alternate compare (Coin)", async ({ page }) => {
    await seedSpectacleShare(page, "coin");
    await runHandoffAlternate(page, {
      alternateTestId: "community-alternate-spend",
      compareText: "Treat now",
    });
  });

  test("spectacle → share → handoff → alternate compare (Clock)", async ({ page }) => {
    await seedSpectacleShare(page, "clock");
    await runHandoffAlternate(page, {
      alternateTestId: "community-alternate-spend",
      compareText: /Glitter ate the umbrella|glitter/i,
    });
  });

  test("spectacle → share → handoff → alternate compare (Spiral)", async ({ page }) => {
    await seedSpectacleShare(page, "spiral");
    await runHandoffAlternate(page, {
      alternateTestId: "community-alternate-borrow",
      compareText: /Borrow now|borrow/i,
    });
  });
});
