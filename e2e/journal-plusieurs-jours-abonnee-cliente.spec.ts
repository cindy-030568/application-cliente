import { expect, test } from "@playwright/test";
import { fermerMotDuJour, seConnecter } from "./outils";

test("abonnée : remplir plusieurs jours de son journal d'un coup, énergie comprise", async ({ page }) => {
  await page.goto("/abonnement");
  await page.getByLabel("Ton prénom").fill("Agathe");
  await page.getByLabel("Ton adresse email").fill("agathe.journal@exemple.fr");
  await page.getByLabel("J’accepte les conditions de vente").check();
  await page.getByLabel("Je veux accéder à mon espace tout de suite").check();
  await page.getByRole("button", { name: "Continuer vers le paiement sécurisé" }).click();
  await page.waitForURL(/\/stripe\/paiement\//);
  await page.getByRole("button", { name: "Payer" }).click();
  await page.waitForURL(/\/abonnement\/merci/);
  await seConnecter(page, "agathe.journal@exemple.fr");
  await page.waitForURL(/\/espace$/);
  await fermerMotDuJour(page);

  await page.goto("/espace/journal");
  await page.getByRole("link", { name: /Remplir plusieurs jours d’un coup/ }).click();
  await expect(page).toHaveURL(/\/espace\/journal\/plusieurs-jours$/);
  await expect(page.getByRole("heading", { name: "Remplir plusieurs jours" })).toBeVisible();

  // Ses pas des 2 derniers jours, en descendant avec « Entrée ».
  const pas = page.getByRole("textbox", { name: /^Pas, / });
  await expect(pas).toHaveCount(14);
  await pas.nth(12).fill("6 200");
  await page.keyboard.press("Enter");
  await page.keyboard.type("9500");

  // Son énergie (colonne du journal des abonnées).
  await page.getByRole("tab", { name: "Énergie" }).click();
  await page.getByRole("textbox", { name: /^Énergie \(1 à 5\), / }).nth(13).fill("4");
  await page.screenshot({ path: "test-results/journal-plusieurs-jours-abonnee.png", fullPage: true });
  await page.getByRole("button", { name: /Enregistrer \(3 cases\)/ }).click();
  await expect(page.getByText("C’est enregistré ✓ (2 jours)")).toBeVisible();

  // Tout est gardé en revenant.
  await page.reload();
  await expect(page.getByRole("textbox", { name: /^Pas, / }).nth(13)).toHaveValue("9500");
  await page.getByRole("tab", { name: "Énergie" }).click();
  await expect(page.getByRole("textbox", { name: /^Énergie \(1 à 5\), / }).nth(13)).toHaveValue("4");
  // Et la journée d'aujourd'hui est marquée remplie dans son journal.
  await page.goto("/espace/journal");
  await expect(page.getByText("déjà remplie ✓")).toBeVisible();
});
