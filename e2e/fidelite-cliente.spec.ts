import { expect, test, type APIRequestContext, type Page } from "@playwright/test";
import { fermerMotDuJour, seConnecter } from "./outils";

const SIMULE = "http://127.0.0.1:54321";
const EMAIL = "mila@exemple.fr";

async function nouvelleAbonnee(page: Page, prenom: string, email: string) {
  await page.goto("/abonnement");
  await page.getByLabel("Ton prénom").fill(prenom);
  await page.getByLabel("Ton adresse email").fill(email);
  await page.getByRole("radio", { name: /Au mois/ }).check();
  await page.getByLabel("J’accepte les conditions de vente").check();
  await page.getByLabel("Je veux accéder à mon espace tout de suite").check();
  await page.getByRole("button", { name: "Continuer vers le paiement sécurisé" }).click();
  await page.waitForURL(/\/stripe\/paiement\//);
  await page.getByRole("button", { name: "Payer" }).click();
  await page.waitForURL(/\/abonnement\/merci/);
  await seConnecter(page, email);
  await page.waitForURL(/\/espace$/);
  await fermerMotDuJour(page);
}

async function etat(request: APIRequestContext) {
  const { abonnees, abonnements } = await (await request.get(`${SIMULE}/__test/abonnees`)).json();
  const fiche = abonnees.find((a: { email: string }) => a.email === EMAIL);
  const sub = abonnements.find((s: { id: string }) => s.id === fiche.stripe_subscription_id);
  const { arrets } = await (await request.get(`${SIMULE}/__test/fidelite`)).json();
  return { fiche, sub, arrets: arrets.filter((a: { cliente_id: string }) => a.cliente_id === fiche.id) };
}

async function ouvrirArret(page: Page) {
  await page.goto("/espace/profil");
  await page.getByRole("link", { name: "Arrêter mon abonnement" }).click();
  await expect(page.getByRole("heading", { name: "Avant de partir…" })).toBeVisible();
}

test.describe.serial("fidélité des abonnées", () => {
  test("pause d'un mois, arrêt en 3 clics, « je reste », passage à l'année", async ({ page, request }) => {
    await nouvelleAbonnee(page, "Mila", EMAIL);

    // Pause : elle commence à la fin de la période payée ; raison gardée pour la coach.
    await ouvrirArret(page);
    await page.getByRole("radio", { name: "Je n’ai pas le temps de m’en servir" }).click();
    await page.getByLabel("Un mot pour moi (facultatif)").fill("Gros mois au travail");
    await expect(page.getByRole("heading", { name: /Et si tu faisais plutôt une pause/ })).toBeVisible();
    await page.screenshot({ path: "test-results/fidelite-arreter.png", fullPage: true });
    await page.getByRole("button", { name: "Faire une pause d’un mois" }).click();
    await expect(page.getByText(/C’est noté 🌿 Tu gardes ton accès jusqu’au/)).toBeVisible();
    let e = await etat(request);
    expect(e.sub.pause_collection).toMatchObject({ behavior: "void" });
    expect(e.fiche.abonnement_pause_des).toBe(e.fiche.abonnement_fin_periode);
    expect(e.arrets).toEqual([expect.objectContaining({ issue: "pause", raison: "temps", commentaire: "Gros mois au travail" })]);

    // Pause prévue : elle peut l'annuler avant qu'elle commence.
    await page.getByRole("link", { name: "Retour à mon profil" }).click();
    await expect(page.getByText(/Pause prévue du/)).toBeVisible();
    await page.getByRole("button", { name: "Annuler ma pause" }).click();
    await expect(page.getByText(/Pause prévue du/)).toHaveCount(0);
    e = await etat(request);
    expect(e.sub.pause_collection).toBeNull();
    expect(e.fiche.abonnement_pause_jusqu_au).toBeNull();

    // Pendant une pause : l'espace est fermé, tout est gardé.
    const jour = (n: number) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
    await request.post(`${SIMULE}/__test/client-maj`, { data: { email: EMAIL, maj: { abonnement_pause_des: jour(-1), abonnement_pause_jusqu_au: jour(29) } } });
    await page.goto("/espace/recettes");
    await page.waitForURL(/\/espace\/pause$/);
    await expect(page.getByRole("heading", { name: "Ton espace est en pause 🌿" })).toBeVisible();
    await expect(page.getByText(/Ton abonnement reprend tout seul le/)).toBeVisible();
    await page.screenshot({ path: "test-results/fidelite-pause.png", fullPage: true });
    await request.post(`${SIMULE}/__test/client-maj`, { data: { email: EMAIL, maj: { abonnement_pause_des: null, abonnement_pause_jusqu_au: null, derniere_pause_le: null } } });

    // Arrêt : profil → « Arrêter mon abonnement » → « Confirmer l'arrêt ».
    await ouvrirArret(page);
    await page.getByRole("button", { name: "Confirmer l’arrêt" }).click();
    await expect(page.getByText(/Ton abonnement est arrêté\. Tu ne seras plus prélevée/)).toBeVisible();
    e = await etat(request);
    expect(e.sub.cancel_at_period_end).toBe(true);
    expect(e.fiche.abonnement_resilie).toBe(true);

    // Elle change d'avis (sur la même page, ou plus tard depuis son profil).
    await page.getByRole("button", { name: "Je reste finalement" }).click();
    await expect(page.getByRole("heading", { name: "Avant de partir…" })).toBeVisible();
    await page.goto("/espace/profil");
    await expect(page.getByText(/prochain renouvellement le/)).toBeVisible();
    e = await etat(request);
    expect(e.sub.cancel_at_period_end).toBe(false);
    expect(e.arrets.find((a: { issue: string }) => a.issue === "arret").annule_le).toBeTruthy();

    // Passage à l'année : économie affichée, confirmation, puis plus de pause ni d'offre annuelle.
    await ouvrirArret(page);
    await page.getByRole("button", { name: "Passer à l’année" }).click();
    await expect(page.getByText(/99,00\s€ \/ an au lieu de 118,80\s€ sur 12 mois : tu économises 19,80\s€, soit 2 mois offerts/)).toBeVisible();
    await page.getByRole("button", { name: "Oui, je passe à l’année" }).click();
    await expect(page.getByText(/Bienvenue dans l’abonnement à l’année/)).toBeVisible();
    e = await etat(request);
    expect(e.sub.items.data[0].price.id).toBe("price_Annuel");
    expect(e.fiche.abonnement_formule).toBe("annuel");
    await ouvrirArret(page);
    await expect(page.getByRole("button", { name: "Faire une pause d’un mois" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Passer à l’année" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Confirmer l’arrêt" })).toBeVisible();
  });

  test("mon bilan du mois : comparaison, mot, objectif, mode sans chiffres", async ({ page, request }) => {
    const d = new Date();
    const mois = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - 1, 1)).toISOString().slice(0, 10);
    const stats = (s: object) => ({ joursRemplis: 0, energie: null, sommeil: null, pas: null, eau: null, seances: 0, defis: 0, ...s });
    await request.post(`${SIMULE}/__test/bilan-mois`, {
      data: {
        email: EMAIL,
        mois,
        donnees: { actuel: stats({ joursRemplis: 22, energie: 3.8, sommeil: 7.5, pas: 8200, seances: 6, defis: 1 }), precedent: stats({ joursRemplis: 15, energie: 3.1, sommeil: 6.75, pas: 6100, seances: 2 }), objectifPrecedent: null },
        mot: "Mila, quel beau mois ! Tu as bougé plus que le mois dernier, ton énergie remonte et tes nuits s’allongent. Je suis fière de toi : garde ce cap, tu es sur le bon chemin 💪",
      },
    });
    await seConnecter(page, EMAIL);
    await page.goto("/espace/profil");
    await fermerMotDuJour(page);
    await page.getByRole("link", { name: /Mes bilans du mois/ }).click();
    await expect(page.getByText("Mila, quel beau mois !", { exact: false })).toBeVisible();
    const sommeil = page.getByRole("listitem").filter({ hasText: "Sommeil" });
    await expect(sommeil).toContainText("7 h 30");
    await expect(sommeil).toContainText("(6 h 45)");
    await page.screenshot({ path: "test-results/bilan-du-mois.png", fullPage: true });

    // Elle choisit une idée d'objectif.
    await page.getByRole("radio", { name: "Boire un grand verre d’eau à chaque repas" }).click();
    await page.getByRole("button", { name: "C’est mon objectif" }).click();
    await expect(page.getByText("C’est noté, je crois en toi 💪")).toBeVisible();
    await expect(page.getByText("🎯 Boire un grand verre d’eau à chaque repas")).toBeVisible();
    const { bilans } = await (await request.get(`${SIMULE}/__test/fidelite`)).json();
    expect(bilans.find((b: { mois: string }) => b.mois === mois)).toMatchObject({ objectif: "Boire un grand verre d’eau à chaque repas" });

    // Sur l'accueil : son objectif du mois (dans la carte « bilan prêt » les 7 premiers jours, puis seul).
    await page.goto("/espace");
    const debutDeMois = new Date().getDate() <= 7;
    await expect(page.getByRole("link", { name: debutDeMois ? /bilan de .* est prêt.*Boire un grand verre d’eau/ : /Mon objectif de .*Boire un grand verre d’eau/ })).toBeVisible();

    // Mode sans chiffres : des mots à la place des nombres.
    await request.post(`${SIMULE}/__test/client-maj`, { data: { email: EMAIL, maj: { mode_sans_chiffres: true } } });
    await page.goto("/espace/bilan-du-mois");
    await expect(page.getByRole("listitem").filter({ hasText: "Sommeil" })).toContainText("En hausse ↗");
    await expect(page.getByText("7 h 30")).toHaveCount(0);
    await request.post(`${SIMULE}/__test/client-maj`, { data: { email: EMAIL, maj: { mode_sans_chiffres: false } } });
  });
});
