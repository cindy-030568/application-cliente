import { expect, test } from "@playwright/test";
import { fermerMotDuJour, seConnecter } from "./outils";

const SOPHIE = "sophie@exemple.fr";

test("connexion d'une cliente avec le code reçu par email", async ({ page }) => {
  await seConnecter(page, SOPHIE);
  await expect(page.getByRole("dialog")).toContainText("Ton petit mot du jour");
  await fermerMotDuJour(page);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Bonjour Sophie");
});

test("un mauvais code est refusé", async ({ page }) => {
  await page.goto("/connexion", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Recevoir un code par email" }).click();
  // Le formulaire « code » remplace celui du mot de passe : on attend qu'il soit là avant de taper.
  await expect(page.getByRole("button", { name: "Recevoir mon code" })).toBeVisible();
  await page.getByLabel("Ton adresse email").fill(SOPHIE);
  await page.getByRole("button", { name: "Recevoir mon code" }).click();
  await expect(page.getByLabel("Code reçu par email")).toBeVisible({ timeout: 15_000 });
  await page.getByLabel("Code reçu par email").fill("000000");
  await page.getByRole("button", { name: "Me connecter" }).click();
  await expect(page.getByText("Ce code ne fonctionne pas ou a expiré")).toBeVisible();
});

// Avant l'envoi du bilan (plus bas) : le bilan de Sophie doit encore être ouvert.
test("l'appli ne démarre pas (aucun code ne tourne) : l'alerte apparaît, et rien ne part à moitié", async ({ browser, page }) => {
  await seConnecter(page, SOPHIE);
  await fermerMotDuJour(page);
  const etat = await page.context().storageState();
  // Comme sur un navigateur trop ancien : la page arrive, mais le code de l'appli ne démarre pas.
  const ctx = await browser.newContext({ storageState: etat, baseURL: "http://localhost:3100", locale: "fr-FR", timezoneId: "Europe/Paris" });
  await ctx.route(/\/_next\/static\/chunks\/.*\.js/, (r) => r.abort());
  const sansJs = await ctx.newPage();
  await sansJs.goto("/suivi/bilan");
  await expect(sansJs.getByText(/est trop ancien pour l’appli/)).toBeVisible({ timeout: 10_000 });
  // Les notes se choisissent quand même (vrais boutons radio)…
  const energie = sansJs.getByRole("radio", { name: /énergie : 6 sur 10/ });
  await energie.locator("xpath=..").click();
  await expect(energie).toBeChecked();
  // … mais le bouton d'envoi reste bloqué : pas de bilan perdu.
  await expect(sansJs.getByRole("button", { name: /Envoyer mon bilan|Enregistrer/ })).toBeDisabled();
  await sansJs.screenshot({ path: "test-results/navigateur-ancien.png" });
  await ctx.close();
});

test("envoi d'un bilan", async ({ page }) => {
  await seConnecter(page, SOPHIE);
  await fermerMotDuJour(page);
  await page.goto("/suivi/bilan");
  await page.getByLabel(/^Poids/).fill("67,4");
  await page.getByLabel("2 ou 3 victoires que tu veux célébrer").fill("3 séances faites et de belles nuits");
  // Un double-clic (réflexe d'ordinateur) garde le choix : il ne le défait plus.
  const energie = page.getByRole("radio", { name: /énergie : 6 sur 10/ });
  await energie.locator("xpath=..").dblclick();
  await expect(energie).toBeChecked();
  const oui = page.getByRole("radio", { name: "Oui", exact: true }).first();
  await oui.locator("xpath=..").dblclick();
  await expect(oui).toBeChecked();
  // Pas de photos : l'app demande confirmation avant d'envoyer.
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: /Envoyer mon bilan/ }).click();
  await page.waitForURL(/\/suivi\/[0-9a-f-]{36}\?envoye=1/);
  await expect(page.getByText("3 séances faites et de belles nuits")).toBeVisible();
});

test("consultation d'une recette adaptée à ses cibles", async ({ page }) => {
  await seConnecter(page, SOPHIE);
  await fermerMotDuJour(page);
  await page.goto("/recettes");
  await page.getByRole("link", { name: /Déjeuner/ }).first().click();
  const recette = page.locator("a[href^='/recettes/'][href*='repas=']").first();
  await expect(recette).toBeVisible();
  await recette.click();
  await expect(page.getByText("Quantités crues, à peser avant cuisson.")).toBeVisible();
  await expect(page.getByText(/\d+\s?g\b/).first()).toBeVisible();
});
