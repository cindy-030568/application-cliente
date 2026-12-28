import { expect, test } from "@playwright/test";
import { fermerMotDuJour, seConnecter } from "./outils";

test("questionnaire de fin : proposé 10 jours avant la fin, facultatif, envoyé une fois", async ({ page }) => {
  // Sophie termine son suivi dans 5 jours : la carte l'invite sur son accueil.
  await seConnecter(page, "sophie@exemple.fr");
  await fermerMotDuJour(page);
  const carte = page.getByRole("link", { name: /Ton avis sur notre accompagnement/ });
  await expect(carte).toContainText("sans obligation");
  await carte.click();
  await expect(page.getByRole("heading", { name: "Ton avis sur notre accompagnement" })).toBeVisible();
  await expect(page.getByText("Je lirai tes réponses avec ton prénom")).toBeVisible();

  // Rien n'est obligatoire, mais au moins une réponse est demandée.
  await page.getByRole("button", { name: "Envoyer mes réponses 💛" }).click();
  await expect(page.getByText("Réponds au moins à une question avant d’envoyer 💛")).toBeVisible();

  await page.getByText("Très contente", { exact: true }).click();
  await page.getByText("Juste comme il faut", { exact: true }).click();
  await page.getByText("Les recettes", { exact: true }).click();
  await page.getByText("Le journal", { exact: true }).click();
  await page.getByLabel("Si tu pouvais changer une chose, ce serait…").fill("Encore plus de recettes rapides pour le soir.");
  await page.screenshot({ path: "test-results/questionnaire-fin-telephone.png", fullPage: true });
  await page.getByRole("button", { name: "Envoyer mes réponses 💛" }).click();
  await expect(page.getByRole("heading", { name: "Merci Sophie 💛" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Envie de laisser un témoignage/ })).toBeVisible();
  await page.getByText("Relire mes réponses").click();
  await expect(page.getByText("Encore plus de recettes rapides pour le soir.")).toBeVisible();
  await expect(page.getByText("Les recettes · Le journal")).toBeVisible();

  // Une fois envoyé, la carte disparaît de l'accueil et du bilan de fin.
  await page.goto("/");
  await expect(page.getByRole("link", { name: /Ton avis sur notre accompagnement/ })).toHaveCount(0);
  await page.goto("/bilan-de-fin");
  await expect(page.getByRole("link", { name: /Ton avis sur notre accompagnement/ })).toHaveCount(0);
});
