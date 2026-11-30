import { expect, test } from "@playwright/test";
import { seConnecter } from "./outils";

const SIMULE = "http://127.0.0.1:54321";

test("rendez-vous : la coach prépare le thème du mois, programme une visio avec replay et répond à une question", async ({ page, request }) => {
  await request.get(`${SIMULE}/__test/lien?question=1`);
  await seConnecter(page, "coach@exemple.fr");
  await page.goto("/coach/lien");
  await expect(page.getByRole("heading", { name: "Le lien avec tes clientes" })).toBeVisible();

  // Les mois sans thème : automatique le 1er, et l'éditeur part du thème automatique.
  const { themePourMois } = await import("../src/lib/themes-depart");
  await expect(page.getByText("Automatique le 1er").first()).toBeVisible();
  const lien = page.getByRole("link", { name: /Automatique le 1er/ }).last();
  const mois = (await lien.getAttribute("href"))!.split("/").pop()! + "-01";
  await lien.click();
  await expect(page.getByLabel("Titre du thème")).toHaveValue(themePourMois(mois).titre);
  await expect(page.getByText(/sera mis en place automatiquement le 1er du mois/)).toBeVisible();
  await page.goto("/coach/lien");

  // Thème du mois suivant.
  await page.getByRole("link", { name: /Automatique|Brouillon|Publié/ }).nth(2).click();
  await page.getByLabel("Titre du thème").fill("Le sucre, sans culpabilité");
  await page.getByLabel("Mon mot pour lancer le thème").fill("Ce mois-ci, on apprivoise le sucre.");
  await page.getByLabel(/Une action par semaine/).fill("- Repérer le sucre caché\n- Un dessert plaisir assumé\n- Remplacer le soda\n- Un goûter maison");
  await page.getByLabel("Un audio (facultatif)").selectOption({ label: "Respirer avant de manger" });
  await page.getByLabel(/Liste de courses de base/).check();
  await page.getByLabel("Publié : visible par tes clientes et tes abonnées").check();
  await page.getByRole("button", { name: "Enregistrer le thème" }).click();
  await expect(page.getByText("Thème enregistré et publié ✓ Tes clientes le voient.")).toBeVisible();
  const etat = await (await request.get(`${SIMULE}/__test/lien`)).json();
  expect(etat.themes.find((t: { titre: string }) => t.titre === "Le sucre, sans culpabilité")).toMatchObject({ actions: ["Repérer le sucre caché", "Un dessert plaisir assumé", "Remplacer le soda", "Un goûter maison"], publie: true });

  // Une visio, puis son replay.
  await page.goto("/coach/lien/visios");
  const demain = new Date(Date.now() + 2 * 864e5).toISOString().slice(0, 10);
  await page.getByLabel("Titre").fill("Visio : le sucre");
  await page.getByLabel("Jour").fill(demain);
  await page.getByLabel("Heure (heure de Paris)").fill("19:30");
  await page.getByLabel("Lien de la visio (Google Meet, Zoom…)").fill("http://zoom.us/j/1");
  await page.getByLabel(/Publiée : visible/).check();
  await page.getByRole("button", { name: "Créer la visio" }).click();
  await expect(page.getByText(/commence par https/)).toBeVisible();
  await page.getByLabel("Lien de la visio (Google Meet, Zoom…)").fill("https://zoom.us/j/123456");
  await page.getByRole("button", { name: "Créer la visio" }).click();
  await page.waitForURL(/\/coach\/lien\/visios\/[0-9a-f-]{36}$/);
  await page.getByLabel(/Replay : lien de la vidéo YouTube/).fill("https://youtu.be/dQw4w9WgXcQ");
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await expect(page.getByText("Visio enregistrée ✓")).toBeVisible();
  const visio = (await (await request.get(`${SIMULE}/__test/lien`)).json()).visios.find((v: { titre: string }) => v.titre === "Visio : le sucre");
  expect(visio).toMatchObject({ lien: "https://zoom.us/j/123456", replay_youtube: "dQw4w9WgXcQ", publie: true });
  expect(new Date(visio.debut).toISOString()).toMatch(/T1[78]:30:00/);

  // Une question en attente (anonyme), réponse publiée pour toutes.
  await page.goto("/coach/lien/questions");
  const question = page.locator("div.rounded-carte", { hasText: "Quel petit-déjeuner avant ma séance du matin ?" });
  await expect(question.getByText("Coachée")).toBeVisible();
  await expect(page.getByText("Claire")).toHaveCount(0);
  await question.getByLabel("Ma réponse").fill("Une banane et un yaourt 30 min avant, ça suffit 💪");
  await question.getByRole("button", { name: "Répondre" }).click();
  // Elle passe dans « Déjà répondues », avec l'étiquette « Réponse publiée ».
  await expect(page.locator("div.rounded-carte", { hasText: "Quel petit-déjeuner avant ma séance du matin ?" })).toContainText("Réponse publiée");
  // L'enregistrement peut finir juste après l'affichage : on attend qu'il soit fait.
  await expect
    .poll(async () => (await (await request.get(`${SIMULE}/__test/lien`)).json()).questions.find((x: { question: string }) => x.question.startsWith("Quel petit-déjeuner")))
    .toMatchObject({ statut: "publiee", reponse: "Une banane et un yaourt 30 min avant, ça suffit 💪" });
  await page.screenshot({ path: "test-results/lien-coach-questions.png", fullPage: true });
});
