import { devices, expect, test } from "@playwright/test";
import { fermerMotDuJour, seConnecter } from "./outils";

test("victoire hors balance : ligne dans le tableau de bord, avec un mot prêt à envoyer", async ({ page }) => {
  await seConnecter(page, "coach@exemple.fr");
  await page.goto("/coach");
  const ligne = page.locator("li", { hasText: "Victoire 🏆" }).first();
  await expect(ligne).toContainText("Nouveau record : Squat goblet à 14 kg");
  await expect(ligne).toContainText("Squat goblet : 14 kg (avant 10 kg)");
  await expect(ligne.getByRole("textbox")).toHaveValue(/Bravo Sophie ! Nouveau record sur Squat goblet \(14 kg\)/);
  await ligne.scrollIntoViewIfNeeded();
  await page.screenshot({ path: "test-results/phase4-victoire-coach.png", fullPage: false });
});

test("périménopause : la coach voit les symptômes notés par sa cliente", async ({ page }) => {
  await seConnecter(page, "coach@exemple.fr");
  await page.goto("/coach/clientes/00000000-0000-0000-0000-0000000000b2/suivi");
  await page.getByRole("navigation", { name: "Son suivi" }).getByRole("link", { name: "Périménopause" }).click();
  const bloc = page.locator("section, div").filter({ has: page.getByRole("heading", { name: "Sa périménopause" }) }).last();
  await expect(bloc).toContainText("Bouffées de chaleur · 2 jours");
  await expect(bloc).toContainText("Sueurs nocturnes · 1 jour");
});

test("compléments : la coach ajoute un complément sur la fiche de sa cliente", async ({ page }) => {
  await seConnecter(page, "coach@exemple.fr");
  await page.goto("/coach/clientes/00000000-0000-0000-0000-00000000000a");
  await page.getByText("Compléments", { exact: true }).click();
  await page.getByLabel("Complément", { exact: true }).fill("Magnésium bisglycinate");
  await page.getByLabel("Combien").fill("2 gélules");
  await page.getByLabel("Quand").selectOption("coucher");
  await page.getByLabel("Précision (facultatif)").fill("avec un grand verre d’eau");
  await page.getByRole("button", { name: "Ajouter à sa liste" }).click();
  await expect(page.getByText("Ajouté à la liste de Sophie ✓")).toBeVisible();
  await expect(page.getByText("Magnésium bisglycinate").first()).toBeVisible();
  await page.getByLabel("Complément", { exact: true }).fill("Vitamine D3");
  await page.getByLabel("Combien").fill("1 goutte");
  await page.getByRole("button", { name: "Ajouter à sa liste" }).click();
  await expect(page.getByText("Vitamine D3").first()).toBeVisible();
  await page.getByText("Vitamine D3").first().scrollIntoViewIfNeeded();
  await page.screenshot({ path: "test-results/phase4-complements-coach.png" });
});

test("fiche « Je mange dehors » : brouillon relu puis publié par la coach", async ({ page, browser }) => {
  await seConnecter(page, "coach@exemple.fr");
  await page.goto("/coach/ressources");
  const ligne = page.locator("li", { hasText: "Je mange dehors" });
  await expect(ligne).toContainText("Brouillon : invisible pour tes clientes");
  await ligne.getByRole("link", { name: /Je mange dehors/ }).click();
  await expect(page.getByRole("heading", { name: "Au restaurant" })).toBeVisible();
  await page.screenshot({ path: "test-results/phase4-fiche-apercu.png", fullPage: true });
  await page.goto("/coach/ressources");
  await page.locator("li", { hasText: "Je mange dehors" }).getByRole("button", { name: "Modifier" }).click();
  await expect(page.getByLabel("Contenu de la fiche")).toHaveValue(/## Au restaurant/);
  await page.getByLabel(/Publiée : visible par tes clientes/).check();
  await page.getByRole("button", { name: "Enregistrer", exact: true }).click();
  await expect(page.getByText("Ressource modifiée.")).toBeVisible();
  await expect(page.locator("li", { hasText: "Je mange dehors" })).not.toContainText("Brouillon");

  // Une fois publiée, la cliente la lit dans ses ressources (sur son téléphone).
  const tel = await browser.newContext({ ...devices["iPhone 13"], baseURL: "http://localhost:3100", locale: "fr-FR", timezoneId: "Europe/Paris" });
  const cliente = await tel.newPage();
  await seConnecter(cliente, "sophie@exemple.fr");
  await fermerMotDuJour(cliente);
  await cliente.goto("/ressources");
  await cliente.getByRole("link", { name: /Je mange dehors/ }).click();
  await expect(cliente.getByRole("heading", { name: "Chez des amis ou en famille" })).toBeVisible();
  await cliente.screenshot({ path: "test-results/phase4-fiche-cliente.png" });
  await tel.close();
});

test("bilan de fin de suivi : la coach règle ses offres, voit l'aperçu et les envies de continuer", async ({ page }) => {
  await seConnecter(page, "coach@exemple.fr");
  await page.goto("/coach/reglages#fin-de-suivi");
  const carte = page.locator("#fin-de-suivi");
  await carte.getByRole("button", { name: "Ajouter une offre" }).click();
  await carte.getByLabel("Offre 2").fill("Programme 3 mois");
  await carte.getByLabel("Description (et le prix si tu veux l’indiquer)").nth(1).fill("3 mois de suivi complet, nutrition et sport.");
  await carte.getByRole("button", { name: "Enregistrer" }).click();
  await expect(carte.getByText("Enregistré ✓")).toBeVisible();
  await page.goto("/coach/clientes/00000000-0000-0000-0000-00000000000a/bilan-de-fin");
  await expect(page.getByText("c’est ce que ta cliente voit en ce moment")).toBeVisible();
  await expect(page.getByText("Programme 3 mois")).toBeVisible();
  // Comme la cliente : la description de l'offre et le bouton qui ouvre WhatsApp.
  await expect(page.getByText("3 mois de suivi complet, nutrition et sport.")).toBeVisible();
  const lien = await page.locator("li", { hasText: "Programme 3 mois" }).getByRole("link", { name: "Ça m’intéresse 💬" }).getAttribute("href");
  expect(lien).toContain("https://wa.me/33600000000?text=");
  await page.screenshot({ path: "test-results/phase4-bilan-fin-coach.png", fullPage: true });
  // L'envie de continuer (envoyée par la cliente dans le test téléphone) apparaît dans le tableau de bord.
  await page.goto("/coach");
  await expect(page.getByText("Envie de continuer avec toi : « Continuer mon accompagnement »")).toBeVisible();
});

test("avis et parrainage : la coach voit les témoignages, les exporte, et les inscriptions parrainées", async ({ page, request }) => {
  // Une amie s'inscrit par le lien de Sophie (code dans le champ caché « parrain »).
  const { createHmac } = await import("node:crypto");
  const corps = JSON.stringify({
    eventId: "evt-parrain",
    eventType: "FORM_RESPONSE",
    createdAt: new Date().toISOString(),
    data: {
      responseId: "rep-e2e-parrain",
      fields: [
        { key: "h", label: "parrain", type: "HIDDEN_FIELDS", value: "CODE0A" },
        { key: "q1", label: "Ton prénom", type: "INPUT_TEXT", value: "Margaux" },
        { key: "q2", label: "Ton nom", type: "INPUT_TEXT", value: "Fictive" },
        { key: "q3", label: "Ton adresse e-mail", type: "INPUT_EMAIL", value: "margaux.fictive@exemple.fr" },
        { key: "q4", label: "Code de parrainage (facultatif)", type: "INPUT_TEXT", value: "CODE0A" },
      ],
    },
  });
  const signature = createHmac("sha256", "tally-test").update(corps).digest("base64");
  expect((await request.post("/api/tally", { data: corps, headers: { "content-type": "application/json", "tally-signature": signature } })).status()).toBe(200);

  await seConnecter(page, "coach@exemple.fr");
  await page.goto("/coach/clientes");
  const fiche = page.locator("#a-valider").locator("div", { hasText: "Margaux Fictive" }).first();
  await expect(fiche).toContainText("Parrainée par Sophie Martin");
  // Sur la fiche de la marraine : sa filleule, et la récompense gérée à la main.
  await page.goto("/coach/clientes/00000000-0000-0000-0000-00000000000a");
  await page.getByText("Parrainage et avis", { exact: true }).click();
  await expect(page.getByText(/Margaux Fictive/)).toBeVisible();
  await page.getByRole("checkbox", { name: "Récompense donnée" }).check();
  await expect(page.getByRole("checkbox", { name: "Récompense donnée" })).toBeChecked();

  // Témoignages (celui de Sophie vient du test téléphone).
  await page.goto("/coach/avis");
  await expect(page.getByText("Publication autorisée, signé « S. »")).toBeVisible();
  await page.screenshot({ path: "test-results/phase4-avis-coach.png", fullPage: true });
  const [csv] = await Promise.all([page.waitForEvent("download"), page.getByRole("link", { name: "Exporter (Excel / CSV)" }).click()]);
  expect(csv.suggestedFilename()).toBe("temoignages.csv");
  const { readFileSync } = await import("node:fs");
  expect(readFileSync(await csv.path(), "utf8")).toContain("Sophie Martin;Oui;S.;Fin de suivi;");
});

test("avis : la coach répond au témoignage, la cliente lit la réponse", async ({ page, browser }) => {
  await seConnecter(page, "coach@exemple.fr");
  await page.goto("/coach/avis");
  await page.getByRole("button", { name: "💌 Répondre" }).first().click();
  await page.getByLabel(/Ta réponse à/).fill("Merci Sophie, ton message me touche beaucoup 💛");
  await page.getByRole("button", { name: "Envoyer ma réponse" }).click();
  await expect(page.getByText("Réponse envoyée 💌")).toBeVisible();
  await expect(page.getByText("Pas encore lue")).toBeVisible();

  // Sur son téléphone : « Je t'ai répondu » dans son profil, puis la réponse sous son témoignage.
  const tel = await browser.newContext({ ...devices["iPhone 13"], baseURL: "http://localhost:3100", locale: "fr-FR", timezoneId: "Europe/Paris" });
  const cliente = await tel.newPage();
  await seConnecter(cliente, "sophie@exemple.fr");
  await cliente.goto("/profil");
  await fermerMotDuJour(cliente);
  await expect(cliente.getByText("Je t’ai répondu 💌")).toBeVisible();
  await cliente.goto("/avis");
  await expect(cliente.getByText("Merci Sophie, ton message me touche beaucoup 💛")).toBeVisible();
  await expect(cliente.getByText("Nouveau", { exact: true })).toBeVisible();
  await cliente.screenshot({ path: "test-results/avis-reponse-cliente.png", fullPage: true });
  await expect.poll(async () => { await cliente.goto("/profil"); return cliente.getByText("Je t’ai répondu 💌").count(); }).toBe(0);
  await tel.close();

  // La coach voit qu'elle l'a lue.
  await page.reload();
  await expect(page.getByText("Lue ✓")).toBeVisible();
  await page.screenshot({ path: "test-results/avis-reponse-coach.png", fullPage: true });
});
