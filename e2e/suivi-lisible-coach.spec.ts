import { devices, expect, test } from "@playwright/test";
import { fermerMotDuJour, seConnecter } from "./outils";

const SOPHIE_ID = "00000000-0000-0000-0000-00000000000a";

test("son suivi : semaine par semaine d'abord, puis bilans, évolution et photos en onglets, sans réglages", async ({ page }) => {
  await seConnecter(page, "coach@exemple.fr");
  await page.goto(`/coach/clientes/${SOPHIE_ID}`);
  await expect(page.getByText("Prochain rendez-vous")).toHaveCount(0);
  await page.getByRole("link", { name: "Ouvrir son suivi et ses bilans" }).click();

  // Premier écran : la semaine par semaine du journal, sans boutons ni graphiques de bilan avant.
  const onglets = page.getByRole("navigation", { name: "Son suivi" });
  await expect(onglets.getByRole("link", { name: "Semaine par semaine" })).toHaveAttribute("aria-current", "page");
  await expect(page.getByRole("heading", { name: "Semaine par semaine" })).toBeVisible();
  await expect(page.getByText("Réglages de son suivi")).toHaveCount(0);
  await expect(page.getByText("Mode sans chiffres")).toHaveCount(0);
  await expect(page.getByRole("link", { name: /Saisir un bilan|Photos de départ/ })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Exporter (Excel / CSV)" })).toHaveCount(0);
  await page.screenshot({ path: "test-results/suivi-coach-semaines.png" });

  // Bilans : la liste, l'export et la saisie d'un bilan.
  await onglets.getByRole("link", { name: /^Bilans/ }).click();
  await expect(page).toHaveURL(/vue=bilans/);
  await expect(page.getByRole("link", { name: "Exporter (Excel / CSV)" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Saisir un bilan" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Historique" }).getByRole("listitem").first()).toBeVisible();
  await page.screenshot({ path: "test-results/suivi-coach-bilans.png" });

  // Évolution : les courbes des bilans.
  await onglets.getByRole("link", { name: "Évolution" }).click();
  await expect(page.getByRole("region", { name: "Évolution" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Saisir un bilan" })).toHaveCount(0);

  // Photos : le bouton des photos de départ est ici.
  await onglets.getByRole("link", { name: /^Photos/ }).click();
  await expect(page.getByRole("link", { name: "Ajouter ses photos de départ" })).toBeVisible();
});

test("la carte « Prochain rendez-vous » n'apparaît plus sur l'accueil de la cliente", async ({ browser }) => {
  const ctx = await browser.newContext({ ...devices["iPhone 13"], baseURL: "http://localhost:3100", locale: "fr-FR", timezoneId: "Europe/Paris" });
  const tel = await ctx.newPage();
  await seConnecter(tel, "sophie@exemple.fr");
  await fermerMotDuJour(tel);
  await expect(tel.getByRole("heading", { level: 1 })).toContainText("Bonjour Sophie");
  await expect(tel.getByText("Prochain rendez-vous")).toHaveCount(0);
  await ctx.close();
});

test("la date de fin du suivi est visible sur sa fiche et dans la liste des clientes", async ({ page }) => {
  await seConnecter(page, "coach@exemple.fr");
  await page.goto(`/coach/clientes/${SOPHIE_ID}`);
  const fin = page.locator("div").filter({ has: page.getByText("Fin du suivi", { exact: true }) }).last();
  await expect(fin).toContainText("dans 5 jours");
  await page.screenshot({ path: "test-results/fin-suivi-fiche.png" });
  await page.goto("/coach/clientes");
  await expect(page.getByRole("link", { name: /Sophie/ }).getByText(/^fin le /)).toBeVisible();
});
