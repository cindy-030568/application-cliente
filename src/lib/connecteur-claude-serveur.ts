import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { DUREE_ACCES_S, DUREE_RAFRAICHIR_S, empreinte, genererSecret, redirectionAutorisee } from "./connecteur-claude";

/** Adresses de retour en plus de celles de Claude : seulement pour les tests (variable absente en production). */
export const redirectionsSupplementaires = () => (process.env.OAUTH_REDIRECTIONS_TEST ?? "").split(",").map((x) => x.trim()).filter(Boolean);

export const COOKIE_RETOUR_OAUTH = "oauth_retour";

export type DemandeAutorisation = { client_id: string; redirect_uri: string; code_challenge: string; state: string | null; nom: string };

/** Vérifie une demande d'autorisation (client connu, adresse de retour enregistrée pour ce client, PKCE S256). */
export async function lireDemande(admin: SupabaseClient, p: URLSearchParams | Record<string, string | undefined>): Promise<{ demande?: DemandeAutorisation; erreur?: string }> {
  const lire = (k: string) => (p instanceof URLSearchParams ? p.get(k) : p[k]) ?? "";
  if (lire("response_type") !== "code") return { erreur: "Type de réponse non pris en charge." };
  if (lire("code_challenge_method") !== "S256" || !/^[A-Za-z0-9_-]{43,128}$/.test(lire("code_challenge"))) return { erreur: "Demande incomplète (PKCE)." };
  const { data: client } = await admin.from("oauth_clients").select("id, nom, redirect_uris").eq("id", lire("client_id")).maybeSingle<{ id: string; nom: string; redirect_uris: string[] }>();
  if (!client) return { erreur: "Application inconnue : reconnecte le connecteur depuis Claude." };
  const redirect_uri = lire("redirect_uri");
  if (!client.redirect_uris.includes(redirect_uri) || !redirectionAutorisee(redirect_uri, redirectionsSupplementaires())) return { erreur: "Adresse de retour non autorisée." };
  return { demande: { client_id: client.id, redirect_uri, code_challenge: lire("code_challenge"), state: lire("state") || null, nom: client.nom } };
}

/** Émet un jeton d'accès (1 h) et un jeton de rafraîchissement (30 j). Seules leurs empreintes sont gardées. */
export async function emettreJetons(admin: SupabaseClient, clientId: string, coachId: string, remplace?: string) {
  const acces = genererSecret();
  const rafraichir = genererSecret();
  const maintenant = Date.now();
  const ligne = {
    client_id: clientId,
    coach_id: coachId,
    acces_hash: empreinte(acces),
    acces_expire_le: new Date(maintenant + DUREE_ACCES_S * 1000).toISOString(),
    rafraichir_hash: empreinte(rafraichir),
    rafraichir_expire_le: new Date(maintenant + DUREE_RAFRAICHIR_S * 1000).toISOString(),
  };
  const { error } = remplace ? await admin.from("oauth_jetons").update(ligne).eq("id", remplace) : await admin.from("oauth_jetons").insert(ligne);
  if (error) return null;
  return { access_token: acces, token_type: "Bearer", expires_in: DUREE_ACCES_S, refresh_token: rafraichir, scope: "lecture" };
}

/** Le jeton présenté par Claude : valide, non révoqué, d'une coach. null sinon. */
export async function verifierJeton(admin: SupabaseClient, entete: string | null): Promise<{ id: string; coach_id: string } | null> {
  const m = (entete ?? "").match(/^Bearer\s+([A-Za-z0-9_-]{20,200})$/);
  if (!m) return null;
  const { data } = await admin
    .from("oauth_jetons")
    .select("id, coach_id, acces_expire_le, revoque_le, dernier_usage")
    .eq("acces_hash", empreinte(m[1]))
    .maybeSingle<{ id: string; coach_id: string; acces_expire_le: string; revoque_le: string | null; dernier_usage: string | null }>();
  if (!data || data.revoque_le || data.acces_expire_le < new Date().toISOString()) return null;
  const { data: profil } = await admin.from("profils").select("role").eq("id", data.coach_id).maybeSingle<{ role: string }>();
  if (profil?.role !== "coach") return null;
  if (!data.dernier_usage || Date.now() - new Date(data.dernier_usage).getTime() > 5 * 60 * 1000) {
    await admin.from("oauth_jetons").update({ dernier_usage: new Date().toISOString() }).eq("id", data.id);
  }
  return { id: data.id, coach_id: data.coach_id };
}
