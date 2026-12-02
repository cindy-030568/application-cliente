import { expect, test } from "@playwright/test";
import { fermerMotDuJour, seConnecter } from "./outils";

const CHROME_109_WIN7 = "Mozilla/5.0 (Windows NT 6.1; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/109.0.0.0 Safari/537.36";

test("navigateur récent : pas d'alerte", async ({ page }) => {
  await seConnecter(page, "sophie@exemple.fr");
  await fermerMotDuJour(page);
  await page.goto("/suivi");
  await page.waitForTimeout(6500);
  await expect(page.getByText(/est trop ancien pour l’appli/)).toBeHidden();
});

test("navigateur trop ancien : elle est prévenue, avec le nom de son navigateur", async ({ browser }) => {
  const ctx = await browser.newContext({ userAgent: CHROME_109_WIN7, viewport: { width: 1280, height: 900 }, baseURL: "http://localhost:3100", locale: "fr-FR", timezoneId: "Europe/Paris" });
  const page = await ctx.newPage();
  await seConnecter(page, "sophie@exemple.fr");
  await fermerMotDuJour(page);
  await expect(page.getByText(/Ton navigateur \(Chrome 109 sur Windows 7\) est trop ancien pour l’appli/)).toBeVisible();
  await ctx.close();
});
