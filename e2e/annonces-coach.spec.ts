import { expect, test } from "@playwright/test";
import { fermerMotDuJour, seConnecter } from "./outils";

test("message de la coach : elle choisit « Mes abonnées », seules les abonnées le voient sur leur accueil", async ({ page, browser }) => {
  await seConnecter(page, "coach@exemple.fr");
  await page.goto("/coach");
  const carte = page
    .locator("div")
    .filter({ has: page.getByRole("heading", { name: "Un message à toutes mes clientes" }) })
    .filter({ has: page.getByLabel("Ton message") })
    .last();
  // « Toutes » est choisi par défaut.
  await expect(carte.getByRole("radio", { name: "Toutes (suivi + abonnées)" })).toBeChecked();
  await carte.getByLabel("Ton message").fill("Les filles, 50 nouvelles recettes vous attendent 🥗");
  await carte.getByText("Mes abonnées", { exact: true }).click();
  await carte.getByLabel("En touchant le message, elle arrive sur…").selectOption("/recettes");
  await carte.getByRole("button", { name: "Envoyer mon message" }).click();
  await expect(carte.getByText(/Publié ✓ Le message reste 24 h sur l’accueil de tes abonnées\./)).toBeVisible();
  await expect(carte.getByText(/Mes abonnées · jusqu’à/)).toBeVisible();
  await page.screenshot({ path: "test-results/annonce-audience.png" });

  // Une nouvelle abonnée : le message est sur son accueil, et le lien mène aux recettes de son espace.
  const abonnee = await browser.newPage();
  await abonnee.goto("/abonnement");
  await abonnee.getByLabel("Ton prénom").fill("Romane");
  await abonnee.getByLabel("Ton adresse email").fill("romane.annonce@exemple.fr");
  await abonnee.getByLabel("J’accepte les conditions de vente").check();
  await abonnee.getByLabel("Je veux accéder à mon espace tout de suite").check();
  await abonnee.getByRole("button", { name: "Continuer vers le paiement sécurisé" }).click();
  await abonnee.waitForURL(/\/stripe\/paiement\//);
  await abonnee.getByRole("button", { name: "Payer" }).click();
  await abonnee.waitForURL(/\/abonnement\/merci/);
  await seConnecter(abonnee, "romane.annonce@exemple.fr");
  await abonnee.waitForURL(/\/espace$/);
  await fermerMotDuJour(abonnee);
  await expect(abonnee.getByText("Les filles, 50 nouvelles recettes vous attendent 🥗")).toBeVisible();
  await expect(abonnee.getByRole("link", { name: "J’y vais →" })).toHaveAttribute("href", "/espace/recettes");
  await abonnee.close();

  // Une cliente en suivi ne le voit pas.
  const coachee = await browser.newPage();
  await seConnecter(coachee, "sophie@exemple.fr");
  await fermerMotDuJour(coachee);
  await expect(coachee.getByRole("heading", { name: /Bonjour/ })).toBeVisible();
  await expect(coachee.getByText("Les filles, 50 nouvelles recettes vous attendent 🥗")).toHaveCount(0);
  await coachee.close();

  // La coach le retire.
  await carte.getByRole("button", { name: "Retirer" }).click();
  await expect(carte.getByText(/Mes abonnées · jusqu’à/)).toHaveCount(0);
});
