"use server";

import { after } from "next/server";
import { revalidatePath } from "next/cache";
import type { SupabaseClient } from "@supabase/supabase-js";
import { etatDepuisStripe, type AbonnementStripe } from "@/lib/abonnement";
import { appliquerEtat, appliquerPause, lireReglagesAbonnement } from "@/lib/abonnees-serveur";
import { exigerAbonnee } from "@/lib/auth";
import { aujourdhuiParis, formaterDate } from "@/lib/bilan";
import { lireRaison, pausePossible, pausePrevue, repriseStripe } from "@/lib/fidelite";
import { notifierCoach } from "@/lib/notifications-coach";
import { annulerPauseStripe, arretFinPeriodeStripe, lireAbonnementStripe, mettreEnPauseStripe, passerAnnuelStripe } from "@/lib/stripe";
import { createAdminClient } from "@/lib/supabase/admin";

export type EtatChoix = { erreur?: string; succes?: string; fait?: "arret" | "pause" | "annuel" | "reste" | "pause_annulee" };

const ERREUR_STRIPE = "Ça n’a pas fonctionné de mon côté. Réessaie dans un instant, ou écris-moi si ça continue.";

/** L'abonnée, son abonnement Stripe et le client « admin » (le serveur tient la fiche à jour). */
async function contexte() {
  const { supabase, profil, fiche } = await exigerAbonnee();
  const { data } = await supabase.from("clientes").select("stripe_subscription_id").eq("id", profil.id).maybeSingle<{ stripe_subscription_id: string | null }>();
  return { profil, fiche, abonnement: data?.stripe_subscription_id ?? null, admin: createAdminClient() };
}

/** Reporte tout de suite l'état renvoyé par Stripe (sans attendre son message). */
async function enregistrer(admin: SupabaseClient, clienteId: string, sub: AbonnementStripe) {
  const etat = etatDepuisStripe(sub);
  if (etat) await appliquerEtat(admin, clienteId, etat, { client: sub.customer, abonnement: sub.id });
  await appliquerPause(admin, clienteId, sub);
}

async function garderChoix(admin: SupabaseClient, clienteId: string, issue: "arret" | "pause" | "annuel", f: FormData) {
  const { raison, commentaire } = lireRaison({ raison: f.get("raison") as string | null, commentaire: f.get("commentaire") as string | null });
  await admin.from("arrets_abonnement").insert({ cliente_id: clienteId, issue, raison, commentaire });
}

function fini(clienteId: string, choix: "arret" | "pause" | "annuel" | "reste") {
  revalidatePath("/espace", "layout");
  after(() => notifierCoach({ type: "abonnement", clienteId, choix }));
}

/** Pause d'un mois, à la fin de la période payée. */
export async function mettreEnPause(_e: EtatChoix, f: FormData): Promise<EtatChoix> {
  const { profil, fiche, abonnement, admin } = await contexte();
  const auj = aujourdhuiParis();
  const possible = pausePossible(fiche, auj);
  if (!possible.ok) return { erreur: possible.raison };
  if (!abonnement) return { erreur: "Ton abonnement est introuvable. Écris-moi, je regarde tout de suite." };
  // Dates posées d'abord (début = fin de la période payée), puis Stripe.
  const { error } = await admin
    .from("clientes")
    .update({ abonnement_pause_des: possible.des, abonnement_pause_jusqu_au: possible.jusquAu, derniere_pause_le: auj })
    .eq("id", profil.id)
    .eq("formule", "abonnement");
  if (error) return { erreur: "La pause n’est pas encore disponible : la mise à jour de l’appli n’est pas terminée. Écris-moi." };
  try {
    await enregistrer(admin, profil.id, await mettreEnPauseStripe(abonnement, repriseStripe(possible.jusquAu)));
  } catch {
    await admin.from("clientes").update({ abonnement_pause_des: null, abonnement_pause_jusqu_au: null, derniere_pause_le: fiche.derniere_pause_le ?? null }).eq("id", profil.id);
    return { erreur: ERREUR_STRIPE };
  }
  await garderChoix(admin, profil.id, "pause", f);
  fini(profil.id, "pause");
  return {
    fait: "pause",
    succes: `C’est noté 🌿 Tu gardes ton accès jusqu’au ${formaterDate(possible.des)}, puis ton espace se met en pause jusqu’au ${formaterDate(possible.jusquAu)}. Tu ne paies rien pendant la pause, et tu retrouveras tout à ton retour.`,
  };
}

/** Elle change d'avis avant le début de la pause. */
export async function annulerMaPause(): Promise<EtatChoix> {
  const { profil, fiche, abonnement, admin } = await contexte();
  if (!pausePrevue(fiche, aujourdhuiParis()) || !abonnement) return { erreur: "Aucune pause à annuler." };
  try {
    await annulerPauseStripe(abonnement);
  } catch {
    return { erreur: ERREUR_STRIPE };
  }
  // La pause n'a pas eu lieu : elle ne compte pas dans « une par an ».
  await admin.from("clientes").update({ abonnement_pause_des: null, abonnement_pause_jusqu_au: null, derniere_pause_le: null }).eq("id", profil.id).eq("formule", "abonnement");
  revalidatePath("/espace", "layout");
  return { fait: "pause_annulee", succes: "Ta pause est annulée : ton abonnement continue normalement 💛" };
}

/** Passage à l'abonnement à l'année (payé tout de suite, moins ce qui reste du mois). */
export async function passerAnnuel(_e: EtatChoix, f: FormData): Promise<EtatChoix> {
  const { profil, fiche, abonnement, admin } = await contexte();
  if (fiche.abonnement_formule !== "mensuel") return { erreur: "Tu es déjà abonnée à l’année." };
  if (fiche.abonnement_resilie) return { erreur: "Ton abonnement est arrêté : clique d’abord sur « Je reste finalement »." };
  const reglages = await lireReglagesAbonnement(admin).catch(() => null);
  if (!abonnement || !reglages?.prixAnnuel) return { erreur: "L’abonnement à l’année n’est pas disponible pour le moment." };
  try {
    const sub = await lireAbonnementStripe(abonnement);
    const article = sub.items?.data?.[0]?.id;
    if (!article) return { erreur: ERREUR_STRIPE };
    const maj = await passerAnnuelStripe(abonnement, article, reglages.prixAnnuel);
    if (maj.pending_update) return { erreur: "Le paiement n’est pas passé : vérifie ta carte (bouton « Ma carte et mes factures »), puis réessaie." };
    await enregistrer(admin, profil.id, maj);
  } catch {
    return { erreur: ERREUR_STRIPE };
  }
  await garderChoix(admin, profil.id, "annuel", f);
  fini(profil.id, "annuel");
  return { fait: "annuel", succes: "Bienvenue dans l’abonnement à l’année 🎉 Merci pour ta confiance, je suis ravie de continuer avec toi." };
}

/** Arrêt à la fin de la période payée (3e clic : profil → « Arrêter mon abonnement » → « Confirmer l'arrêt »). */
export async function arreterAbonnement(_e: EtatChoix, f: FormData): Promise<EtatChoix> {
  const { profil, fiche, abonnement, admin } = await contexte();
  if (fiche.abonnement_resilie) return { fait: "arret", succes: "Ton abonnement est déjà arrêté." };
  if (!abonnement) return { erreur: "Ton abonnement est introuvable. Écris-moi, je l’arrête pour toi tout de suite." };
  try {
    // Une pause prévue n'a plus de sens : on l'annule.
    if (pausePrevue(fiche, aujourdhuiParis())) {
      await annulerPauseStripe(abonnement);
      await admin.from("clientes").update({ abonnement_pause_des: null, abonnement_pause_jusqu_au: null, derniere_pause_le: null }).eq("id", profil.id).eq("formule", "abonnement");
    }
    await enregistrer(admin, profil.id, await arretFinPeriodeStripe(abonnement, true));
  } catch {
    return { erreur: "L’arrêt n’a pas pu être enregistré. Réessaie dans un instant ; si ça continue, écris-moi et je l’arrête pour toi." };
  }
  await garderChoix(admin, profil.id, "arret", f);
  fini(profil.id, "arret");
  const fin = fiche.abonnement_fin_periode ? formaterDate(fiche.abonnement_fin_periode) : null;
  return {
    fait: "arret",
    succes: `Ton abonnement est arrêté. Tu ne seras plus prélevée, et tu gardes ton accès ${fin ? `jusqu’au ${fin}` : "jusqu’à la fin de la période payée"}. Merci pour ces moments ensemble 💛`,
  };
}

/** « Je reste finalement » : elle revient sur l'arrêt avant la fin de la période. */
export async function resterAbonnee(): Promise<EtatChoix> {
  const { profil, fiche, abonnement, admin } = await contexte();
  if (!fiche.abonnement_resilie || !abonnement) return { erreur: "Ton abonnement n’est pas arrêté." };
  try {
    await enregistrer(admin, profil.id, await arretFinPeriodeStripe(abonnement, false));
  } catch {
    return { erreur: ERREUR_STRIPE };
  }
  const { data: dernier } = await admin
    .from("arrets_abonnement")
    .select("id")
    .eq("cliente_id", profil.id)
    .eq("issue", "arret")
    .is("annule_le", null)
    .order("cree_le", { ascending: false })
    .limit(1)
    .maybeSingle<{ id: string }>();
  if (dernier) await admin.from("arrets_abonnement").update({ annule_le: new Date().toISOString() }).eq("id", dernier.id);
  fini(profil.id, "reste");
  return { fait: "reste", succes: "Trop contente que tu restes 💛 Ton abonnement continue normalement." };
}
