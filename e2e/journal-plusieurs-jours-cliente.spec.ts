import { expect, test } from "@playwright/test";
import { fermerMotDuJour, seConnecter } from "./outils";

test("journal : remplir plusieurs jours d'un coup, une mesure pour tous les jours", async ({ page }) => {
  await seConnecter(page, "sophie@exemple.fr");
  await fermerMotDuJour(page);
  await page.goto("/suivi/journal");
  await page.getByRole("link", { name: /Remplir plusieurs jours d’un coup/ }).click();
  await expect(page.getByRole("heading", { name: "Remplir plusieurs jours" })).toBeVisible();

  // Les pas des 3 derniers jours, en descendant avec « Entrée » (comme une colonne de tableur).
  const pas = page.getByRole("textbox", { name: /^Pas, / });
  await expect(pas).toHaveCount(14);
  await pas.nth(11).fill("4 300");
  await page.keyboard.press("Enter");
  await expect(pas.nth(12)).toBeFocused();
  await page.keyboard.type("8.071");
  await page.keyboard.press("Enter");
  await page.keyboard.type("3100");

  // Puis le sommeil, pour les mêmes jours.
  await page.getByRole("tab", { name: "Sommeil" }).click();
  const sommeil = page.getByRole("textbox", { name: /^Sommeil, / });
  await sommeil.nth(12).fill("8h30");
  await sommeil.nth(13).fill("9");
  await page.screenshot({ path: "test-results/journal-plusieurs-jours-telephone.png", fullPage: true });

  // Une valeur impossible est signalée, rien n'est perdu.
  await page.getByRole("tab", { name: "Stress" }).click();
  await page.getByRole("textbox", { name: /^Stress \(1 à 5\), / }).nth(13).fill("7");
  await page.getByRole("button", { name: /Enregistrer \(6 cases\)/ }).click();
  await expect(page.getByText(/Stress : « 7 » n’est pas valide/)).toBeVisible();
  await page.getByRole("textbox", { name: /^Stress \(1 à 5\), / }).nth(13).fill("2");
  await page.getByRole("button", { name: /Enregistrer \(6 cases\)/ }).click();
  await expect(page.getByText("C’est enregistré ✓ (3 jours)")).toBeVisible();

  // Dans le journal, la journée d'aujourd'hui a bien ses valeurs (et le reste est gardé).
  await page.goto("/suivi/journal");
  await expect(page.getByRole("textbox", { name: "Pas (NEAT)" })).toHaveValue("3100");
  await expect(page.getByRole("textbox", { name: "Sommeil" })).toHaveValue("9h");

  // Sur ordinateur : tout le tableau d'un coup.
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/suivi/journal/plusieurs-jours");
  await expect(page.getByRole("textbox", { name: /^Digestion \(1 à 5\), / }).first()).toBeVisible();
  await expect(page.getByRole("textbox", { name: /^Pas, / }).nth(12)).toHaveValue("8071");
  await page.screenshot({ path: "test-results/journal-plusieurs-jours-ordinateur.png", fullPage: true });
});
