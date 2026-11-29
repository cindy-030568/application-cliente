import { devices, expect, test } from "@playwright/test";
import { fermerMotDuJour, seConnecter } from "./outils";

const BILAN = "b0000000-0000-0000-0000-000000000003";

test("bilan envoyé trop vite : la coach le rouvre avec un mot, la cliente le complète et le renvoie, il revient à traiter", async ({ page, browser }) => {
  // La coach rouvre le bilan de Sophie.
  await seConnecter(page, "coach@exemple.fr");
  await page.goto(`/coach/bilans/${BILAN}`);
  await page.getByRole("button", { name: "Rouvrir le bilan" }).click();
  await page.getByLabel("Un mot pour elle (facultatif)").fill("Tu peux ajouter ta réponse sur la digestion ? 💛");
  await page.getByRole("button", { name: "Rouvrir et la prévenir" }).click();
  await expect(page.getByText("Bilan rouvert ✓ Elle est prévenue et peut le compléter.")).toBeVisible();
  await expect(page.getByText("Rouvert : en attente de ta cliente")).toBeVisible();
  await page.screenshot({ path: "test-results/bilan-rouvert-coach.png", fullPage: true });
  await page.goto("/coach/bilans?onglet=rouverts");
  await expect(page.locator(`a[href="/coach/bilans/${BILAN}"]`)).toContainText("En attente de ta cliente");

  // Sophie, sur son téléphone : l'encadré sur l'accueil, puis elle complète et renvoie.
  const contexte = await browser.newContext({ ...devices["iPhone 13"] });
  const sophie = await contexte.newPage();
  await seConnecter(sophie, "sophie@exemple.fr");
  await fermerMotDuJour(sophie);
  const encadre = sophie.getByRole("link", { name: /J’ai rouvert ton bilan du/ });
  await expect(encadre).toContainText("Tu peux ajouter ta réponse sur la digestion ? 💛");
  await sophie.screenshot({ path: "test-results/bilan-rouvert-cliente.png" });
  await encadre.click();
  await expect(sophie.getByRole("heading", { name: "Compléter mon bilan" })).toBeVisible();
  await sophie.getByRole("button", { name: "Renvoyer mon bilan" }).click();
  await sophie.waitForURL(new RegExp(`/suivi/${BILAN}\\?envoye=1`));
  await expect(sophie.getByText("Bilan bien reçu. Bravo d’avoir pris ce temps pour toi 💛")).toBeVisible();
  await sophie.goto("/");
  await fermerMotDuJour(sophie);
  await expect(sophie.getByRole("link", { name: /J’ai rouvert ton bilan du/ })).toHaveCount(0);
  await contexte.close();

  // De retour dans la file : à traiter, « Complété ».
  await page.goto("/coach/bilans");
  await expect(page.locator(`a[href="/coach/bilans/${BILAN}"]`)).toContainText("Complété");
  await page.goto(`/coach/bilans/${BILAN}`);
  await expect(page.getByText("Complété après réouverture")).toBeVisible();
});
