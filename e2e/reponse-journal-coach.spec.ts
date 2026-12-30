import { devices, expect, test } from "@playwright/test";
import { fermerMotDuJour, seConnecter } from "./outils";

const SOPHIE = "00000000-0000-0000-0000-00000000000a";

test("journal : la coach répond à une observation, la cliente la lit sous sa journée", async ({ page, browser }) => {
  await seConnecter(page, "coach@exemple.fr");
  await page.goto(`/coach/clientes/${SOPHIE}/suivi`);
  // Dans le tableau de ses semaines : un petit « Répondre » sous l'observation, rien de plus.
  const semaine = page.locator("details").filter({ hasText: "Fatiguée, peu dormi" });
  await semaine.locator("summary").click();
  const cellule = semaine.locator("td").filter({ hasText: "Fatiguée, peu dormi" });
  await cellule.getByRole("button", { name: "💌 Répondre" }).click();
  await cellule.getByLabel("Ta réponse").fill("Couche-toi un peu plus tôt ce soir, et garde ta séance légère demain 💛");
  await cellule.getByRole("button", { name: "Envoyer" }).click();
  await expect(cellule.getByRole("button", { name: /Couche-toi un peu plus tôt.*envoyée/ })).toBeVisible();
  await cellule.scrollIntoViewIfNeeded();
  await page.screenshot({ path: "test-results/reponse-journal-coach.png", fullPage: false });

  // Sophie, sur son téléphone : la carte « Je t'ai répondu » sur l'accueil, puis la réponse dans son journal.
  const tel = await browser.newContext({ ...devices["iPhone 13"] });
  const cliente = await tel.newPage();
  await seConnecter(cliente, "sophie@exemple.fr");
  await fermerMotDuJour(cliente);
  await cliente.getByRole("link", { name: /Je t’ai répondu/ }).click();
  const mesReponses = cliente.locator("#mes-reponses");
  await expect(mesReponses).toContainText("Tu as noté : « Fatiguée, peu dormi »");
  await expect(mesReponses).toContainText("Couche-toi un peu plus tôt ce soir");
  await expect(mesReponses.getByText("Nouveau")).toBeVisible();
  await mesReponses.scrollIntoViewIfNeeded();
  await cliente.screenshot({ path: "test-results/reponse-journal-cliente.png" });
  // Une fois lue, la carte quitte l'accueil.
  await expect.poll(async () => { await cliente.goto("/"); return cliente.getByRole("link", { name: /Je t’ai répondu/ }).count(); }).toBe(0);
  await tel.close();

  // De mon côté : « lue ✓ », puis je modifie et je retire ma réponse.
  await page.reload();
  await semaine.locator("summary").click();
  const reponse = cellule.getByRole("button", { name: /lue ✓/ });
  await expect(reponse).toBeVisible();
  await reponse.click();
  await cellule.getByLabel("Ta réponse").fill("Repose-toi bien 💛");
  await cellule.getByRole("button", { name: "Envoyer" }).click();
  await expect(cellule.getByRole("button", { name: /Repose-toi bien/ })).toBeVisible();
  await cellule.getByRole("button", { name: /Repose-toi bien/ }).click();
  await cellule.getByRole("button", { name: "Retirer" }).click();
  await expect(cellule.getByRole("button", { name: "💌 Répondre" })).toBeVisible();
});
