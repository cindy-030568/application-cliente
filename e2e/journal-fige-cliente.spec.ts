import { expect, test } from "@playwright/test";
import { fermerMotDuJour, seConnecter } from "./outils";

const SIMULE = "http://127.0.0.1:54321";
const EMAIL = "sophie@exemple.fr";
const jour = (n: number) => new Date(Date.now() + n * 86400000).toLocaleDateString("en-CA", { timeZone: "Europe/Paris" });

test("coaching terminé (date de fin passée) : le journal se relit mais ne se remplit plus", async ({ page, request }) => {
  await request.post(`${SIMULE}/__test/client-maj`, { data: { email: EMAIL, maj: { date_fin: jour(-1) } } });
  try {
    await seConnecter(page, EMAIL);
    await fermerMotDuJour(page);
    // Plus de rappel « journal du jour » sur l'accueil.
    await expect(page.getByRole("link", { name: /Mon journal du jour/ })).toHaveCount(0);
    await page.goto("/suivi");
    await expect(page.getByRole("link", { name: /Ton suivi est terminé : relis tes semaines/ })).toBeVisible();
    await page.getByRole("link", { name: /Mon journal/ }).click();
    await expect(page.getByRole("heading", { name: "Ton suivi est terminé" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Revoir mon bilan de fin de suivi" })).toBeVisible();
    // Aucun champ à remplir, plus de tableau « plusieurs jours ».
    await expect(page.getByRole("textbox", { name: "Pas (NEAT)" })).toHaveCount(0);
    await expect(page.getByRole("link", { name: /Remplir plusieurs jours d’un coup/ })).toHaveCount(0);
    await page.screenshot({ path: "test-results/journal-fige-telephone.png", fullPage: true });
    await page.goto("/suivi/journal/plusieurs-jours");
    await expect(page).toHaveURL(/\/suivi\/journal$/);
  } finally {
    await request.post(`${SIMULE}/__test/client-maj`, { data: { email: EMAIL, maj: { date_fin: jour(5) } } });
  }
});
