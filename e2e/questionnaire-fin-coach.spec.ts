import { expect, test } from "@playwright/test";
import { seConnecter } from "./outils";

const SOPHIE = "00000000-0000-0000-0000-00000000000a";

test("questionnaire de fin : la coach est prévenue, lit les réponses, voit la synthèse et modifie les questions", async ({ page }) => {
  await seConnecter(page, "coach@exemple.fr");
  // Le questionnaire envoyé par Sophie (test téléphone) apparaît dans le tableau de bord.
  const ligne = page.getByRole("link", { name: /Questionnaire de fin reçu : à lire/ });
  await expect(ligne).toBeVisible();
  await ligne.click();
  await expect(page).toHaveURL(new RegExp(`/coach/clientes/${SOPHIE}#questionnaire-fin`));
  const bloc = page.locator("#questionnaire-fin");
  await expect(bloc).toContainText("Juste comme il faut");
  await expect(bloc).toContainText("Encore plus de recettes rapides pour le soir.");

  // La synthèse de tous les questionnaires.
  await page.goto("/coach/avis");
  await page.getByRole("link", { name: "Questionnaires de fin" }).click();
  await expect(page.getByRole("heading", { name: "En résumé · 1 questionnaire" })).toBeVisible();
  await expect(page.getByText("Nouveau")).toBeVisible();
  await page.screenshot({ path: "test-results/questionnaire-fin-coach.png", fullPage: true });
  await page.getByRole("button", { name: "Marquer comme lu" }).click();
  await expect(page.getByText("Lu ✓")).toBeVisible();
  await page.goto("/coach");
  await expect(page.getByRole("link", { name: /Questionnaire de fin reçu : à lire/ })).toHaveCount(0);

  // Les questions se modifient dans Réglages, avec les mêmes outils que le questionnaire d'arrivée.
  await page.goto("/coach/reglages#questionnaire-fin");
  await page.locator("#questionnaire-fin").getByRole("link", { name: "Modifier les questions" }).click();
  await expect(page.getByRole("heading", { name: "Questionnaire de fin de coaching" })).toBeVisible();
  const ajout = page.locator("form").filter({ has: page.getByRole("button", { name: "Ajouter la question" }) });
  await ajout.getByLabel("Question", { exact: true }).fill("As-tu trouvé l’appli facile à utiliser ?");
  await ajout.getByLabel("Type de réponse").selectOption("choix");
  await expect(ajout.getByLabel("Type de réponse").locator("option")).toHaveCount(4);
  await ajout.getByLabel("Réponses possibles, une par ligne").fill("Oui\nPlutôt\nPas vraiment");
  await ajout.getByLabel("Section (titre du groupe)").fill("L’appli");
  await ajout.getByRole("button", { name: "Ajouter la question" }).click();
  await expect(page.getByText("Question ajoutée.")).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: "L’appli" })).toBeVisible();
});
