import { createHash, randomBytes } from "node:crypto";
import { expect, test } from "@playwright/test";
import { seConnecter } from "./outils";

const RETOUR = "http://127.0.0.1:54321/__test/retour-claude";
const SOPHIE = "C00000A";

test("connecteur Claude : la coach autorise, Claude lit en lecture seule des données pseudonymisées, puis la coach coupe l'accès", async ({ page, request }) => {
  // Claude découvre comment se connecter.
  const ressource = await (await request.get("/.well-known/oauth-protected-resource")).json();
  expect(ressource.resource).toMatch(/\/api\/mcp$/);
  const serveur = await (await request.get("/.well-known/oauth-authorization-server")).json();
  expect(serveur.code_challenge_methods_supported).toEqual(["S256"]);
  const sansJeton = await request.post("/api/mcp", { data: { jsonrpc: "2.0", id: 1, method: "tools/list" } });
  expect(sansJeton.status()).toBe(401);
  expect(sansJeton.headers()["www-authenticate"]).toContain("resource_metadata=");

  // Inscription : seule une adresse de retour de Claude est acceptée.
  expect((await request.post("/api/oauth/inscription", { data: { client_name: "Pirate", redirect_uris: ["https://pirate.example/cb"] } })).status()).toBe(400);
  const inscription = await request.post("/api/oauth/inscription", { data: { client_name: "Claude (test)", redirect_uris: [RETOUR] } });
  expect(inscription.status()).toBe(201);
  const { client_id } = await inscription.json();

  // La coach, pas encore connectée : elle se connecte, revient sur l'autorisation et autorise.
  const verifier = randomBytes(32).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  const autoriser = `/api/oauth/autoriser?${new URLSearchParams({ response_type: "code", client_id, redirect_uri: RETOUR, code_challenge: challenge, code_challenge_method: "S256", state: "etat-123" })}`;
  await page.goto(autoriser);
  await expect(page).toHaveURL(/\/connexion/);
  await seConnecter(page, "coach@exemple.fr");
  await page.waitForURL(/\/coach\/claude\/autoriser\?/);
  await expect(page.getByRole("heading", { name: "Autoriser Claude ?" })).toBeVisible();
  await expect(page.getByText(/Lecture seule/)).toBeVisible();
  await page.screenshot({ path: "test-results/claude-autoriser.png", fullPage: true });
  await page.getByRole("button", { name: "Autoriser Claude" }).click();
  await page.waitForURL(/__test\/retour-claude/);
  const retour = new URL(page.url());
  expect(retour.searchParams.get("state")).toBe("etat-123");
  const code = retour.searchParams.get("code")!;

  // Échange du code (PKCE) ; un code ne sert qu'une fois.
  const echange = (v: string) => request.post("/api/oauth/jeton", { form: { grant_type: "authorization_code", code, redirect_uri: RETOUR, client_id, code_verifier: v } });
  const jetons = await (await echange(verifier)).json();
  expect(jetons.access_token).toBeTruthy();
  expect((await echange(verifier)).status()).toBe(400);

  const mcp = (token: string, method: string, params: Record<string, unknown> = {}) =>
    request.post("/api/mcp", { headers: { authorization: `Bearer ${token}` }, data: { jsonrpc: "2.0", id: Math.random(), method, params } });
  const outil = async (name: string, args: Record<string, unknown> = {}) => (await (await mcp(jetons.access_token, "tools/call", { name, arguments: args })).json()).result.content[0].text as string;

  const reponseInit = await mcp(jetons.access_token, "initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "test", version: "1" } });
  expect(reponseInit.status(), await reponseInit.text()).toBe(200);
  const init = await reponseInit.json();
  expect(init.result.serverInfo.name).toBe("fitw_cindy");
  const liste = await (await mcp(jetons.access_token, "tools/list")).json();
  expect(liste.result.tools.map((t: { name: string }) => t.name)).toEqual(["vue_ensemble", "suivi_cliente", "bilan_detaille", "programme_sportif", "plan_alimentaire"]);

  // Les données : des codes, jamais de noms ni d'emails.
  const interdits = /Sophie|Martin|Nathalie|Durand|@exemple\.fr|\.jpg/;
  const vue = await outil("vue_ensemble");
  expect(vue).toContain(SOPHIE);
  expect(vue).not.toMatch(interdits);
  const suivi = await outil("suivi_cliente", { code: SOPHIE, semaines: 8 });
  expect(suivi).toContain("BILANS ET MESURES");
  expect(suivi).not.toMatch(interdits);
  const bilan = await outil("bilan_detaille", { code: SOPHIE });
  expect(bilan).toContain(`CLIENTE ${SOPHIE}`);
  expect(bilan).not.toMatch(interdits);
  const programme = await outil("programme_sportif", { code: SOPHIE });
  expect(programme).toContain("programme sportif");
  expect(programme).not.toMatch(interdits);
  const plan = await outil("plan_alimentaire", { code: SOPHIE });
  expect(plan).toContain("plan alimentaire");
  expect(plan).not.toMatch(interdits);
  expect(await outil("suivi_cliente", { code: "C999999" })).toContain("Aucune cliente en suivi");

  // Renouvellement du jeton (rotation : l'ancien ne sert plus).
  const renouvele = await (await request.post("/api/oauth/jeton", { form: { grant_type: "refresh_token", refresh_token: jetons.refresh_token, client_id } })).json();
  expect(renouvele.access_token).toBeTruthy();
  expect((await request.post("/api/oauth/jeton", { form: { grant_type: "refresh_token", refresh_token: jetons.refresh_token, client_id } })).status()).toBe(400);

  // La coach : qui est qui, et elle coupe la connexion.
  await page.goto("/coach/claude");
  await expect(page.getByRole("row", { name: new RegExp(`${SOPHIE}.*Sophie Martin`) })).toBeVisible();
  await expect(page.getByText("Claude (test)")).toBeVisible();
  await page.screenshot({ path: "test-results/claude-coach.png", fullPage: true });
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Couper" }).click();
  await expect(page.getByText("Connexion coupée ✓")).toBeVisible();
  expect((await mcp(renouvele.access_token, "tools/list")).status()).toBe(401);
});
