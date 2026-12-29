import { devices, expect, test } from "@playwright/test";
import { fermerMotDuJour, seConnecter } from "./outils";

const SOPHIE = "00000000-0000-0000-0000-00000000000a";

test("journal : la coach répond à une observation, la cliente la lit sous sa journée", async ({ page, browser }) => {
  await seConnecter(page, "coach@exemple.fr");
  await page.goto(`/coach/clientes/${SOPHIE}/suivi`);
  const bloc = page.locator("#observations");
  await expect(bloc.getByRole("heading", { name: "Ses observations" })).toBeVisible();
  await expect(bloc).toContainText("« Fatiguée, peu dormi »");
  await bloc.getByRole("button", { name: "💌 Répondre" }).click();
  await bloc.getByLabel("Ta réponse à Sophie").fill("Couche-toi un peu plus tôt ce soir, et garde ta séance légère demain 💛");
  await bloc.getByRole("button", { name: "Envoyer ma réponse" }).click();
  await expect(bloc.getByText("Réponse envoyée 💌")).toBeVisible();
  await expect(bloc.getByText("pas encore lue")).toBeVisible();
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
  await expect(bloc.getByText(/lue ✓/)).toBeVisible();
  await bloc.getByRole("button", { name: "Modifier" }).click();
  await bloc.getByLabel("Ta réponse à Sophie").fill("Repose-toi bien 💛");
  await bloc.getByRole("button", { name: "Enregistrer" }).click();
  await expect(bloc.getByText("Réponse modifiée ✓")).toBeVisible();
  await bloc.getByRole("button", { name: "Retirer" }).click();
  await expect(bloc.getByRole("button", { name: "💌 Répondre" })).toBeVisible();
});
