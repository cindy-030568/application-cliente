import { expect, test } from "@playwright/test";
import { fermerMotDuJour, seConnecter } from "./outils";

const SIMULE = "http://127.0.0.1:54321";

test("sans suivi sport : les séances express ont leur carte sur l'accueil et s'ouvrent", async ({ page, request }) => {
  await request.post(`${SIMULE}/__test/sport`, { data: { actif: false } });
  try {
    await seConnecter(page, "sophie@exemple.fr");
    await fermerMotDuJour(page);
    await expect(page.getByRole("link", { name: "Mon programme sportif" })).toHaveCount(0);
    const carte = page.getByRole("link", { name: /Séances express Des petites séances guidées/ });
    await carte.scrollIntoViewIfNeeded();
    await page.screenshot({ path: "test-results/express-sans-sport-accueil.png" });
    await carte.click();
    await expect(page.getByRole("heading", { name: "Séances express" })).toBeVisible();
    await page.getByRole("link", { name: /C’est parti/ }).first().click();
    await expect(page).toHaveURL(/\/seance\/express\//);
  } finally {
    await request.post(`${SIMULE}/__test/sport`, { data: { actif: true } });
  }
});
