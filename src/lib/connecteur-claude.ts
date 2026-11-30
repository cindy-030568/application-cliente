/**
 * Connecteur Claude (lecture seule, données pseudonymisées) : logique pure, testée.
 * - OAuth 2.1 (PKCE S256, inscription dynamique) pour que seule la coach autorise Claude ;
 * - protocole MCP (JSON-RPC) : les outils que Claude peut appeler ;
 * - pseudonymisation des textes libres.
 */
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { masquerIdentite } from "./bilan-claude";
import { joursEntre } from "./bilan";

/** Adresses de retour acceptées : seulement celles de Claude (claude.ai, claude.com). */
export const REDIRECTIONS_CLAUDE = ["https://claude.ai/api/mcp/auth_callback", "https://claude.com/api/mcp/auth_callback"];

export const DUREE_CODE_S = 10 * 60;
export const DUREE_ACCES_S = 60 * 60;
export const DUREE_RAFRAICHIR_S = 30 * 24 * 60 * 60;

/** Un secret aléatoire (code, jeton), lisible dans une adresse. */
export const genererSecret = () => randomBytes(32).toString("base64url");
/** Empreinte gardée en base : jamais le secret lui-même. */
export const empreinte = (secret: string) => createHash("sha256").update(secret).digest("hex");

/** PKCE (S256) : le « verifier » envoyé à la fin correspond-il au « challenge » envoyé au début ? */
export function pkceValide(verifier: string | null | undefined, challenge: string): boolean {
  if (!verifier || !/^[A-Za-z0-9\-._~]{43,128}$/.test(verifier)) return false;
  const calcule = Buffer.from(createHash("sha256").update(verifier).digest("base64url"));
  const attendu = Buffer.from(challenge);
  return calcule.length === attendu.length && timingSafeEqual(calcule, attendu);
}

/** Une adresse de retour est-elle autorisée ? (celles de Claude, plus d'éventuelles adresses de test) */
export function redirectionAutorisee(uri: string, supplementaires: string[] = []): boolean {
  return [...REDIRECTIONS_CLAUDE, ...supplementaires].includes(uri);
}

/** Les métadonnées que Claude lit pour savoir comment se connecter. */
export function metadonneesServeur(site: string) {
  return {
    issuer: site,
    authorization_endpoint: `${site}/api/oauth/autoriser`,
    token_endpoint: `${site}/api/oauth/jeton`,
    registration_endpoint: `${site}/api/oauth/inscription`,
    response_types_supported: ["code"],
    grant_types_supported: ["authorization_code", "refresh_token"],
    code_challenge_methods_supported: ["S256"],
    token_endpoint_auth_methods_supported: ["none"],
    scopes_supported: ["lecture"],
  };
}
export function metadonneesRessource(site: string) {
  return { resource: `${site}/api/mcp`, authorization_servers: [site], scopes_supported: ["lecture"], bearer_methods_supported: ["header"] };
}

// ---------------------------------------------------------------- Pseudonymisation

const EMAIL = /[^\s@<>()]+@[^\s@<>()]+\.[a-z]{2,}/gi;
const TELEPHONE = /(?:\+33\s?|0)[1-9](?:[\s.-]?\d{2}){4}/g;
const LIEN = /https?:\/\/\S+/gi;

/** Texte libre d'une cliente : prénom et nom retirés, emails, téléphones et liens masqués. */
export function pseudonymiser(texte: string | null | undefined, noms: string[]): string {
  if (!texte) return "";
  return masquerIdentite(texte, noms).replace(EMAIL, "[email]").replace(TELEPHONE, "[téléphone]").replace(LIEN, "[lien]");
}

/** « aujourd'hui », « hier », « il y a 12 j » : jamais de date précise. */
export function ilYa(jour: string, aujourdhui: string): string {
  const n = joursEntre(jour.slice(0, 10), aujourdhui);
  if (n <= 0) return "aujourd’hui";
  if (n === 1) return "hier";
  return `il y a ${n} j`;
}

/** Tranche d'âge plutôt que l'âge exact. */
export function trancheAge(age: number | null): string | null {
  if (age === null || !Number.isFinite(age)) return null;
  const d = Math.floor(age / 5) * 5;
  return `${d}-${d + 4} ans`;
}

export const CODE_CLIENTE = /^C[0-9A-F]{6}$/;
export const normaliserCode = (code: unknown) => String(code ?? "").trim().toUpperCase();

// ---------------------------------------------------------------- MCP (JSON-RPC)

export const VERSIONS_MCP = ["2025-06-18", "2025-03-26", "2024-11-05"];

export const OUTILS = [
  {
    name: "vue_ensemble",
    title: "Vue d’ensemble des clientes",
    description:
      "Toutes les clientes coachées en suivi, identifiées par un code (jamais de nom) : semaine de suivi, dernier bilan, bilans à traiter ou en retard, journal et séances des 14 derniers jours, dernière visite. Pour repérer qui décroche, qui progresse, et par qui commencer.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
  },
  {
    name: "suivi_cliente",
    title: "Suivi d’une cliente",
    description:
      "Le suivi complet d’une cliente (par son code) sur les dernières semaines : profil (tranche d’âge, objectif, besoins), mesures et ressentis de chaque bilan, journal quotidien (sommeil, eau, pas, stress, digestion, poids), séances faites avec ressenti, retours déjà envoyés par la coach.",
    inputSchema: {
      type: "object",
      properties: {
        code: { type: "string", description: "Code de la cliente, ex. C7F3A2 (voir vue_ensemble)." },
        semaines: { type: "integer", minimum: 1, maximum: 26, description: "Nombre de semaines à regarder (6 par défaut)." },
      },
      required: ["code"],
      additionalProperties: false,
    },
  },
  {
    name: "bilan_detaille",
    title: "Bilan détaillé",
    description:
      "Un bilan d’une cliente en détail, comparé au précédent (toutes les réponses, écarts de mesures), et le retour de la coach s’il y en a un. Par défaut le dernier bilan ; « rang » = 2 pour l’avant-dernier, etc. Pour préparer une réponse de bilan.",
    inputSchema: {
      type: "object",
      properties: {
        code: { type: "string", description: "Code de la cliente." },
        rang: { type: "integer", minimum: 1, maximum: 30, description: "1 = dernier bilan (par défaut), 2 = l’avant-dernier…" },
      },
      required: ["code"],
      additionalProperties: false,
    },
  },
  {
    name: "programme_sportif",
    title: "Programme sportif",
    description:
      "Le programme sportif en cours d’une cliente (séances, blocs, exercices, séries, charges, repos, consignes), les séances faites récemment et l’évolution des charges notées. Pour préparer le programme suivant.",
    inputSchema: { type: "object", properties: { code: { type: "string", description: "Code de la cliente." } }, required: ["code"], additionalProperties: false },
  },
  {
    name: "plan_alimentaire",
    title: "Plan alimentaire",
    description:
      "Le plan alimentaire en cours d’une cliente (repas, aliments et quantités, alternatives, recommandations), ses objectifs caloriques et macros, et les aliments qu’elle exclut. Pour préparer un nouveau plan.",
    inputSchema: { type: "object", properties: { code: { type: "string", description: "Code de la cliente." } }, required: ["code"], additionalProperties: false },
  },
] as const;
export type NomOutil = (typeof OUTILS)[number]["name"];
export const estOutil = (n: unknown): n is NomOutil => OUTILS.some((o) => o.name === n);

export const CONSIGNES_SERVEUR =
  "Données de suivi de clientes d’une coach en nutrition et sport, en lecture seule. Les clientes sont pseudonymisées : chacune a un code (ex. C7F3A2) ; ne cherche jamais à deviner leur identité. Commence par vue_ensemble pour connaître les codes. Réponds en français, avec bienveillance, sans diagnostic médical.";

export type RequeteRpc = { jsonrpc: "2.0"; id?: string | number | null; method: string; params?: Record<string, unknown> };

export const reponseRpc = (id: RequeteRpc["id"], result: unknown) => ({ jsonrpc: "2.0" as const, id: id ?? null, result });
export const erreurRpc = (id: RequeteRpc["id"], code: number, message: string) => ({ jsonrpc: "2.0" as const, id: id ?? null, error: { code, message } });
