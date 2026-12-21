import { expect, test } from "@playwright/test";
import { fermerMotDuJour, seConnecter } from "./outils";

test("abonnée : elle active ses notifications depuis son profil, et règle celles des défis", async ({ page }) => {
  await page.goto("/abonnement");
  await page.getByLabel("Ton prénom").fill("Clémence");
  await page.getByLabel("Ton adresse email").fill("clemence.notifs@exemple.fr");
  await page.getByLabel("J’accepte les conditions de vente").check();
  await page.getByLabel("Je veux accéder à mon espace tout de suite").check();
  await page.getByRole("button", { name: "Continuer vers le paiement sécurisé" }).click();
  await page.waitForURL(/\/stripe\/paiement\//);
  await page.getByRole("button", { name: "Payer" }).click();
  await page.waitForURL(/\/abonnement\/merci/);
  await seConnecter(page, "clemence.notifs@exemple.fr");
  await page.waitForURL(/\/espace$/);
  await fermerMotDuJour(page);

  await page.goto("/espace/profil");
  await expect(page.getByRole("heading", { name: "Mes notifications" })).toBeVisible();
  // Pas de rappels par email dans l'espace abonnées.
  await expect(page.getByText("Par email", { exact: true })).toHaveCount(0);
  // Sur iPhone, l'app doit d'abord être installée sur l'écran d'accueil.
  await expect(page.getByText(/Sur iPhone, installe d’abord l’app sur ton écran d’accueil/)).toBeVisible();
  await page.screenshot({ path: "test-results/notifs-abonnee.png", fullPage: true });

  // L'interrupteur des défis est enregistré tout de suite.
  const defis = page.getByRole("switch", { name: /Mes défis du mois/ });
  const avant = await defis.isChecked();
  await defis.click({ force: true });
  await expect(defis).toBeChecked({ checked: !avant });
  await page.waitForLoadState("networkidle");
  await page.reload();
  await expect(page.getByRole("switch", { name: /Mes défis du mois/ })).toBeChecked({ checked: !avant });
});
