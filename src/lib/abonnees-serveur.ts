import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { aujourdhuiParis } from "./bilan";
import { pauseDepuisStripe, type AbonnementStripe, type EtatAbonnement } from "./abonnement";
import { enPause } from "./fidelite";

export type Formule = "coaching" | "abonnement";

/** La formule d'un compte (« coaching » avant la mise à jour 0045, ou si elle n'est pas lisible). */
export async function lireFormule(supabase: SupabaseClient, id: string): Promise<Formule> {
  const { data, error } = await supabase.from("clientes").select("formule").eq("id", id).maybeSingle<{ formule: Formule }>();
  return !error && data?.formule === "abonnement" ? "abonnement" : "coaching";
}

/** Identifiants des abonnées (pour les écarter des automatismes du coaching). Vide avant 0045. */
export async function idsAbonnees(admin: SupabaseClient): Promise<Set<string>> {
  const { data, error } = await admin.from("clientes").select("id").eq("formule", "abonnement");
  return new Set(error ? [] : (data ?? []).map((c) => c.id as string));
}

export type ReglagesAbonnement = {
  actif: boolean;
  prixMensuel: string | null;
  prixAnnuel: string | null;
  titre: string;
  texte: string;
  lienCgv: string | null;
  lienCoaching: string | null;
};

/** Réglages de l'offre (lecture serveur : la page publique n'a pas de session). null avant 0045. */
export async function lireReglagesAbonnement(admin: SupabaseClient): Promise<ReglagesAbonnement | null> {
  const { data, error } = await admin
    .from("reglages")
    .select("abonnement_actif, abonnement_prix_mensuel, abonnement_prix_annuel, abonnement_titre, abonnement_texte, lien_cgv, lien_inscription")
    .maybeSingle<{
      abonnement_actif: boolean;
      abonnement_prix_mensuel: string | null;
      abonnement_prix_annuel: string | null;
      abonnement_titre: string;
      abonnement_texte: string;
      lien_cgv: string | null;
      lien_inscription: string | null;
    }>();
  if (error || !data) return null;
  return {
    actif: data.abonnement_actif,
    prixMensuel: data.abonnement_prix_mensuel,
    prixAnnuel: data.abonnement_prix_annuel,
    titre: data.abonnement_titre,
    texte: data.abonnement_texte,
    lienCgv: data.lien_cgv,
    lienCoaching: data.lien_inscription,
  };
}

export type FicheAbonnee = {
  id: string;
  statut: "active" | "terminee" | "fermee";
  formule: Formule;
  stripe_customer_id: string | null;
  abonnement_statut: string | null;
  abonnement_formule: string | null;
  abonnement_fin_periode: string | null;
  abonnement_resilie: boolean;
  mode_sans_chiffres: boolean;
  /** Pause (mise à jour 0052) : absents tant qu'elle n'est pas faite. */
  abonnement_pause_des?: string | null;
  abonnement_pause_jusqu_au?: string | null;
  derniere_pause_le?: string | null;
};
export const COLONNES_ABONNEE = "id, statut, formule, stripe_customer_id, abonnement_statut, abonnement_formule, abonnement_fin_periode, abonnement_resilie, mode_sans_chiffres";
export const COLONNES_PAUSE = "abonnement_pause_des, abonnement_pause_jusqu_au, derniere_pause_le";

/** La fiche de l'abonnée, avec la pause si la mise à jour 0052 est faite. */
export async function lireFicheAbonnee(supabase: SupabaseClient, id: string): Promise<{ data: FicheAbonnee | null; error: unknown }> {
  const complet = await supabase.from("clientes").select(`${COLONNES_ABONNEE}, ${COLONNES_PAUSE}`).eq("id", id).maybeSingle<FicheAbonnee>();
  if (!complet.error) {
    const f = complet.data;
    // Colonnes de pause toujours présentes (null si vides) : signe que la mise à jour 0052 est faite.
    return { data: f ? { ...f, abonnement_pause_des: f.abonnement_pause_des ?? null, abonnement_pause_jusqu_au: f.abonnement_pause_jusqu_au ?? null, derniere_pause_le: f.derniere_pause_le ?? null } : null, error: null };
  }
  return supabase.from("clientes").select(COLONNES_ABONNEE).eq("id", id).maybeSingle<FicheAbonnee>();
}

/** Abonnées en pause aujourd'hui : pas de notification pendant la pause. Vide avant 0052. */
export async function idsAbonneesEnPause(admin: SupabaseClient, aujourdhui = aujourdhuiParis()): Promise<Set<string>> {
  const { data, error } = await admin
    .from("clientes")
    .select("id, abonnement_pause_des, abonnement_pause_jusqu_au")
    .eq("formule", "abonnement")
    .gt("abonnement_pause_jusqu_au", aujourdhui);
  if (error) return new Set();
  return new Set(
    (data ?? [])
      .filter((c) => enPause(c as { abonnement_pause_des: string | null; abonnement_pause_jusqu_au: string | null }, aujourdhui))
      .map((c) => c.id as string),
  );
}

/**
 * Reporte la pause vue par Stripe sur la fiche : posée (dates gardées si elles existent déjà),
 * ou finie / annulée (dates effacées ; la date de la dernière pause reste, pour « une par an »).
 */
export async function appliquerPause(admin: SupabaseClient, clienteId: string, a: AbonnementStripe) {
  const pause = pauseDepuisStripe(a);
  const { data: avant, error } = await admin.from("clientes").select(COLONNES_PAUSE).eq("id", clienteId).maybeSingle<{
    abonnement_pause_des: string | null;
    abonnement_pause_jusqu_au: string | null;
    derniere_pause_le: string | null;
  }>();
  if (error || !avant) return; // mise à jour 0052 pas encore faite
  if (!pause) {
    if (avant.abonnement_pause_jusqu_au || avant.abonnement_pause_des) {
      await admin.from("clientes").update({ abonnement_pause_des: null, abonnement_pause_jusqu_au: null }).eq("id", clienteId).eq("formule", "abonnement");
    }
    return;
  }
  if (avant.abonnement_pause_jusqu_au === pause.jusquAu) return;
  const auj = aujourdhuiParis();
  await admin
    .from("clientes")
    .update({ abonnement_pause_jusqu_au: pause.jusquAu, abonnement_pause_des: avant.abonnement_pause_des ?? auj, derniere_pause_le: avant.derniere_pause_le ?? auj })
    .eq("id", clienteId)
    .eq("formule", "abonnement");
}

/** Applique l'état d'un abonnement Stripe à la fiche de l'abonnée (accès ouvert ou fermé). */
export async function appliquerEtat(admin: SupabaseClient, clienteId: string, e: EtatAbonnement, ids: { client?: string; abonnement?: string }) {
  const { data: avant } = await admin.from("clientes").select("statut, ferme_le").eq("id", clienteId).maybeSingle<{ statut: string; ferme_le: string | null }>();
  return admin
    .from("clientes")
    .update({
      ...e,
      ...(ids.client ? { stripe_customer_id: ids.client } : {}),
      ...(ids.abonnement ? { stripe_subscription_id: ids.abonnement } : {}),
      // Fermée : la date compte pour les 6 mois de conservation. Rouverte : on l'efface.
      ferme_le: e.statut === "fermee" ? (avant?.statut === "fermee" && avant.ferme_le ? avant.ferme_le : aujourdhuiParis()) : null,
    })
    .eq("id", clienteId)
    .eq("formule", "abonnement");
}
