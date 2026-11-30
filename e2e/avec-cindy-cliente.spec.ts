import { expect, test } from "@playwright/test";
import { fermerMotDuJour, seConnecter } from "./outils";

const SIMULE = "http://127.0.0.1:54321";

test("Avec Cindy (coachée) : thème du mois et action de la semaine, visio en cours, replay, ma question, réponses anonymes", async ({ page, request }) => {
  await request.get(`${SIMULE}/__test/lien?demo=1`);
  await seConnecter(page, "sophie@exemple.fr");
  await fermerMotDuJour(page);

  // Accueil : l'encart « Avec Cindy ».
  const carte = page.getByRole("link", { name: /Avec Cindy/ }).first();
  await expect(carte).toContainText("Mieux dormir");
  await expect(carte).toContainText(/Cette semaine :/);
  await carte.click();
  await expect(page.getByRole("heading", { name: "Avec Cindy", level: 1 })).toBeVisible();

  // Le thème : son mot, l'audio, les actions à cocher, les liens.
  await expect(page.getByText("Ce mois-ci, on prend soin de notre sommeil 💛")).toBeVisible();
  await expect(page.getByRole("link", { name: /Écouter : Respirer avant de manger/ })).toBeVisible();
  await expect(page.getByText("· cette semaine")).toBeVisible();
  const action = page.getByRole("checkbox", { name: /Me coucher à heure fixe/ });
  await action.check();
  await expect(action).toBeChecked();
  await expect(async () => {
    const etat = await (await request.get(`${SIMULE}/__test/lien`)).json();
    expect(etat.actions.some((a: { action: number }) => a.action === 0)).toBe(true);
  }).toPass();
  await expect(page.getByRole("link", { name: /Guide : bien démarrer/ })).toBeVisible();

  // La visio en cours : le lien est là ; le replay de la précédente.
  await expect(page.getByRole("link", { name: "Rejoindre la visio" })).toHaveAttribute("href", "https://meet.google.com/abc-defg-hij");
  await expect(page.getByText("Visio de novembre")).toBeVisible();

  // Les réponses publiées, sans savoir qui a demandé ; puis sa propre question.
  await expect(page.getByText("« Comment gérer les fringales du soir ? »")).toBeVisible();
  await page.getByText("« Comment gérer les fringales du soir ? »").click();
  await expect(page.getByText("Une collation protéinée vers 17h fait des merveilles 💛")).toBeVisible();
  await page.getByLabel("Ta question du mois").fill("Est-ce que je peux faire du sport à jeun ?");
  await page.getByRole("button", { name: "Envoyer ma question" }).click();
  await expect(page.getByText("« Est-ce que je peux faire du sport à jeun ? »")).toBeVisible();
  await expect(page.getByLabel("Ta question du mois")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Retirer ma question" })).toBeVisible();
  await page.screenshot({ path: "test-results/avec-cindy.png", fullPage: true });
});

test("Avec Cindy (abonnée) : le thème du mois et la visio dans son espace", async ({ page, request }) => {
  await request.get(`${SIMULE}/__test/lien?demo=1`);
  await page.goto("/abonnement");
  await page.getByLabel("Ton prénom").fill("Maëlle");
  await page.getByLabel("Ton adresse email").fill("maelle@exemple.fr");
  await page.getByLabel("J’accepte les conditions de vente").check();
  await page.getByLabel("Je veux accéder à mon espace tout de suite").check();
  await page.getByRole("button", { name: "Continuer vers le paiement sécurisé" }).click();
  await page.getByRole("button", { name: "Payer" }).click();
  await page.waitForURL(/\/abonnement\/merci/);
  await seConnecter(page, "maelle@exemple.fr");
  await page.waitForURL(/\/espace$/);
  await fermerMotDuJour(page);
  await page.getByRole("link", { name: /Avec Cindy/ }).first().click();
  await expect(page.getByRole("heading", { name: "Mieux dormir" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Rejoindre la visio" })).toBeVisible();
  // La fiche réservée aux coachées n'apparaît pas chez une abonnée ; l'audio (coché pour les abonnées), si.
  await expect(page.getByRole("link", { name: /Guide : bien démarrer/ })).toHaveCount(0);
  await expect(page.getByRole("link", { name: /Écouter : Respirer avant de manger/ })).toBeVisible();
});

test("thème du mois automatique : sans thème prévu par la coach, celui du mois se met en place tout seul", async ({ page, request }) => {
  const { themePourMois } = await import("../src/lib/themes-depart");
  await request.get(`${SIMULE}/__test/lien?vider=1`);
  const mois = new Date().toISOString().slice(0, 7) + "-01";
  const attendu = themePourMois(mois);
  await seConnecter(page, "sophie@exemple.fr");
  await fermerMotDuJour(page);
  await page.goto("/avec-cindy");
  await expect(page.getByRole("heading", { name: attendu.titre })).toBeVisible();
  await expect(page.getByText(attendu.actions[0])).toBeVisible();
  const etat = await (await request.get(`${SIMULE}/__test/lien`)).json();
  expect(etat.themes.find((t: { mois: string }) => t.mois === mois)).toMatchObject({ auto: true, publie: true, actions: attendu.actions });
  // On remet le thème de démonstration pour les autres tests.
  await request.get(`${SIMULE}/__test/lien?vider=1&demo=1`);
});
