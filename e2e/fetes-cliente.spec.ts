import { expect, test, type Page } from "@playwright/test";
import { fermerMotDuJour, seConnecter } from "./outils";

// Pendant les tests, le module est visible toute l'année (FETES_TOUJOURS, playwright.config.ts).

async function verifierDefi(page: Page) {
  const caseBalade = page.getByRole("checkbox", { name: "Faire une balade digestive après un repas de fête" });
  await caseBalade.check();
  await expect(page.getByText(/1 sur 8/)).toBeVisible();
  // Gardé sur son téléphone : toujours coché en revenant.
  await page.reload();
  await expect(page.getByRole("checkbox", { name: "Faire une balade digestive après un repas de fête" })).toBeChecked();
  await caseBalade.uncheck();
}

test("cliente coachée : la carte Spécial fêtes ouvre mes repères, le mini-défi, les recettes et les séances", async ({ page }) => {
  await seConnecter(page, "sophie@exemple.fr");
  await fermerMotDuJour(page);
  const carte = page.getByRole("link", { name: /Spécial fêtes/ });
  await expect(carte).toBeVisible();
  await page.screenshot({ path: "test-results/fetes-accueil.png" });
  await carte.click();
  await expect(page).toHaveURL(/\/fetes$/);
  await expect(page.getByRole("heading", { name: "Spécial fêtes 🎄" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Mes repères pour les repas de fête" })).toBeVisible();
  // « Pendant le repas » est ouvert d'office, « Le lendemain » s'ouvre d'un clic.
  await expect(page.getByText(/Savoure : pose ta fourchette/)).toBeVisible();
  await page.getByText("Le lendemain", { exact: true }).click();
  await expect(page.getByText(/Pas de « rattrapage », pas de jeûne punitif/)).toBeVisible();
  await expect(page.getByRole("heading", { name: "Mes recettes pour les fêtes" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Toutes mes séances express" })).toBeVisible();
  await page.screenshot({ path: "test-results/fetes-page.png", fullPage: true });
  await verifierDefi(page);
});

test("abonnée : la carte Spécial fêtes et la sélection de recettes festives", async ({ page }) => {
  await page.goto("/abonnement");
  await page.getByLabel("Ton prénom").fill("Noëlle");
  await page.getByLabel("Ton adresse email").fill("noelle@exemple.fr");
  await page.getByLabel("J’accepte les conditions de vente").check();
  await page.getByLabel("Je veux accéder à mon espace tout de suite").check();
  await page.getByRole("button", { name: "Continuer vers le paiement sécurisé" }).click();
  await page.waitForURL(/\/stripe\/paiement\//);
  await page.getByRole("button", { name: "Payer" }).click();
  await page.waitForURL(/\/abonnement\/merci/);
  await seConnecter(page, "noelle@exemple.fr");
  await page.waitForURL(/\/espace$/);
  await fermerMotDuJour(page);

  await page.getByRole("link", { name: /Spécial fêtes/ }).click();
  await expect(page).toHaveURL(/\/espace\/fetes$/);
  await expect(page.getByRole("heading", { name: "Mon mini-défi des fêtes ✨" })).toBeVisible();
  await page.getByRole("link", { name: "Mousse chocolat-skyr & framboises" }).click();
  await expect(page).toHaveURL(/\/espace\/recettes\//);
  await expect(page.getByRole("heading", { name: "Mousse chocolat-skyr & framboises" })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole("link", { name: "Toutes mes séances express" })).toHaveAttribute("href", "/espace/bouger");
  await verifierDefi(page);
});
