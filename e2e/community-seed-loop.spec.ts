import { test, expect } from "@playwright/test";
import { killServiceWorkerForE2e, waitForQaReady } from "./helpers";

/**
 * Community seed loop — handoff → witness → alternate timeline.
 */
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

  test("spectacle → share → handoff → alternate compare", async ({ page }) => {
    await page.goto("/?mode=islands&skipIntro=1");
    await waitForQaReady(page);

    await page.evaluate(async () => {
      await window.__QA__!.seedSignatureLoop("spectacle_ready", "coin");
    });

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

    await page.getByTestId("community-handoff").click({ force: true });
    await expect(page.getByTestId("harbor-felt-witness-name")).toBeVisible({ timeout: 5_000 });
    await expect(share).toBeVisible();

    await page.getByTestId("harbor-felt-witness-name").fill("Parent");
    await page.getByTestId("harbor-felt-witness-caution").click({ force: true });

    await expect(page.getByTestId("community-alternate-pick")).toBeVisible({ timeout: 5_000 });
    await page.getByTestId("community-alternate-spend").click({ force: true });

    await expect(page.getByTestId("community-alternate-compare")).toBeVisible({ timeout: 5_000 });
    await expect(page.getByTestId("community-alternate-compare")).toContainText(
      "Treat now",
    );
  });
});
