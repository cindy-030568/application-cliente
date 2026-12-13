import { devices, expect, test } from "@playwright/test";
import { fermerMotDuJour, seConnecter } from "./outils";

const SOPHIE_ID = "00000000-0000-0000-0000-00000000000a";

test("fiche allégée : plus de « Prochain rendez-vous », ni pour la coach ni pour la cliente", async ({ page, browser }) => {
  await seConnecter(page, "coach@exemple.fr");
  await page.goto(`/coach/clientes/${SOPHIE_ID}`);
  await expect(page.getByRole("link", { name: "Ouvrir son suivi et ses bilans" })).toBeVisible();
  await expect(page.getByText("Prochain rendez-vous")).toHaveCount(0);

  await page.goto(`/coach/clientes/${SOPHIE_ID}/suivi`);
  const carte = page.locator("div").filter({ has: page.getByRole("heading", { name: "Réglages de son suivi" }) }).last();
  await expect(carte.getByLabel("Mode sans chiffres")).toBeVisible();
  await expect(carte.getByText("Prochain rendez-vous")).toHaveCount(0);
  await expect(carte.getByText("Lien de visio")).toHaveCount(0);
  await carte.getByRole("button", { name: "Enregistrer" }).click();
  await expect(carte.getByText("Réglages du suivi enregistrés.")).toBeVisible();
  await carte.screenshot({ path: "test-results/reglages-suivi-allege.png" });

  // Sur son téléphone : la carte « Prochain rendez-vous » n'apparaît plus sur l'accueil.
  const ctx = await browser.newContext({ ...devices["iPhone 13"], baseURL: "http://localhost:3100", locale: "fr-FR", timezoneId: "Europe/Paris" });
  const tel = await ctx.newPage();
  await seConnecter(tel, "sophie@exemple.fr");
  await fermerMotDuJour(tel);
  await expect(tel.getByRole("heading", { level: 1 })).toContainText("Bonjour Sophie");
  await expect(tel.getByText("Prochain rendez-vous")).toHaveCount(0);
  await ctx.close();
});
