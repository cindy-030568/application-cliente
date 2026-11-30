import { expect, test } from "@playwright/test";
import { seConnecter } from "./outils";

test("abonnées : la coach voit les pauses, passages à l'année et raisons d'arrêt", async ({ page }) => {
  await seConnecter(page, "coach@exemple.fr");
  await page.goto("/coach/abonnees");
  const carte = page.locator("div.rounded-carte", { has: page.getByRole("heading", { name: "Avant de partir (12 derniers mois)" }) });
  await expect(carte).toBeVisible();
  await expect(carte.locator("div", { hasText: "pauses d’un mois" }).last()).toContainText("1");
  await expect(carte.locator("div", { hasText: "passages à l’année" }).last()).toContainText("1");
  await expect(carte.locator("div", { hasText: "arrêts confirmés" }).last()).toContainText("0");
  await expect(page.getByRole("listitem").filter({ hasText: "mila@exemple.fr" })).toContainText("à l’année");
});
