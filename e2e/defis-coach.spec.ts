import { expect, test } from "@playwright/test";
import { seConnecter } from "./outils";

test("défis du mois : la coach crée un défi avec l'aperçu de la règle, le publie et suit les participantes", async ({ page }) => {
  await seConnecter(page, "coach@exemple.fr");
  await page.goto("/coach/defis");
  await expect(page.getByRole("heading", { name: "Mes défis" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Bouger un peu plus chaque jour/ })).toContainText("En cours");
  await expect(page.getByRole("link", { name: /Brouillon sommeil/ })).toContainText("Brouillon");

  await page.getByRole("link", { name: /Nouveau défi/ }).click();
  await page.getByLabel("Titre").fill("Des nuits qui font du bien");
  await page.getByText("😴 Sommeil").click();
  await expect(page.getByLabel("Heures de sommeil par nuit")).toHaveValue("7");
  await page.getByLabel("Heures de sommeil par nuit").fill("7,5");
  await expect(page.getByText(/^😴 7 h 30 de sommeil ou plus, au moins \d+ nuits, du /)).toBeVisible();
  await page.getByLabel("Nombre de nuits à réussir").fill("12");
  await expect(page.getByText(/au moins 12 nuits/)).toBeVisible();
  // Un défi qui commence dans le futur : la coach est prévenue.
  const demain = new Date(Date.now() + 2 * 864e5).toISOString().slice(0, 10);
  await page.getByLabel("Début").fill(demain);
  await expect(page.getByText(/Ce défi commence dans le futur/)).toBeVisible();
  await page.getByText("Les membres de la communauté").click();
  await page.getByLabel(/Publié tout de suite/).check();
  await page.screenshot({ path: "test-results/defis-coach-nouveau.png", fullPage: true });
  await page.getByRole("button", { name: "Créer le défi" }).click();
  await page.waitForURL(/\/coach\/defis\/[0-9a-f-]{36}$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Des nuits qui font du bien");
  await expect(page.getByText("Publié", { exact: true })).toBeVisible();

  // Un défi existant : la liste des participantes et sa modification.
  await page.goto("/coach/defis/d3f10000-0000-4000-8000-000000000001");
  await expect(page.getByRole("heading", { name: "Participantes" })).toBeVisible();
  await page.getByLabel("Nombre de jours à réussir").fill("99");
  await page.getByRole("button", { name: "Enregistrer" }).evaluate((b: HTMLButtonElement) => b.form?.setAttribute("novalidate", ""));
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await expect(page.getByText(/Ce défi compte 31 jours : l’objectif ne peut pas être plus grand/)).toBeVisible();
  await page.screenshot({ path: "test-results/defis-coach.png", fullPage: true });
});

test("défis du mois : la coach ajoute d'un clic les défis préparés pour 2027, publiés", async ({ page }) => {
  test.skip(new Date().toISOString().slice(0, 10) > "2027-12-31", "les défis préparés sont pour 2027");
  await seConnecter(page, "coach@exemple.fr");
  await page.goto("/coach/defis");
  const carte = page.locator("div").filter({ has: page.getByRole("heading", { name: /défis? prêts? pour/ }) }).last();
  await expect(carte.getByText("📒 Janvier, je prends soin de moi")).toBeVisible();
  await expect(carte.getByText("2 séances par semaine, 4 semaines de suite")).toBeVisible();
  await carte.screenshot({ path: "test-results/defis-depart-carte.png" });
  await expect(carte.getByLabel("Les publier tout de suite")).toBeChecked();
  await carte.getByRole("button", { name: /Ajouter les \d+ défis/ }).click();
  await expect(page.getByText(/défis ajoutés ✓ Chacun apparaîtra chez tes clientes 2 semaines avant son début/)).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: /prêts? pour/ })).toHaveCount(0);
  const janvier = page.getByRole("link", { name: /Janvier, je prends soin de moi/ });
  await expect(janvier).toContainText("Ton journal rempli au moins 20 jours, du 1er au 31 janvier");
  await expect(janvier).toContainText("Toutes les clientes en suivi + abonnées");
  await expect(janvier).toContainText(/À venir|En cours/);
});
