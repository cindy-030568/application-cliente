"use server";

import { after } from "next/server";
import { revalidatePath } from "next/cache";
import { envoyerPushCliente } from "@/lib/envoi-rappels";
import { createAdminClient } from "@/lib/supabase/admin";
import { SESSION_PERDUE, UUID, sessionCoach } from "../clientes/verification";

export type EtatAvisCoach = { erreur?: string; succes?: string };

/** La coach retire un témoignage (elle ne peut jamais en modifier le texte ni l'autorisation). */
export async function supprimerAvisCoach(id: string): Promise<EtatAvisCoach> {
  const session = await sessionCoach();
  if (!session) return { erreur: SESSION_PERDUE };
  if (!UUID.test(id)) return { erreur: "Témoignage introuvable." };
  const { error } = await session.supabase.from("avis").delete().eq("id", id);
  if (error) return { erreur: "La suppression a échoué." };
  revalidatePath("/coach/avis");
  return { succes: "Témoignage supprimé." };
}

/**
 * Réponse de la coach sous un témoignage (texte vide : réponse retirée).
 * La cliente la lit dans « Mes témoignages » ; première réponse : notification sur son téléphone.
 */
export async function repondreAvis(id: string, texte: string): Promise<EtatAvisCoach & { reponse?: string | null }> {
  const session = await sessionCoach();
  if (!session) return { erreur: SESSION_PERDUE };
  if (!UUID.test(id)) return { erreur: "Témoignage introuvable." };
  const reponse = texte.trim();
  if (reponse.length > 2000) return { erreur: "Ta réponse est un peu longue (2 000 caractères au plus)." };
  const { data: avant } = await session.supabase.from("avis").select("cliente_id, reponse").eq("id", id).maybeSingle<{ cliente_id: string; reponse?: string | null }>();
  if (!avant) return { erreur: "Témoignage introuvable (elle l’a peut-être retiré)." };
  const { error } = await session.supabase.rpc("repondre_avis", { p_avis: id, p_reponse: reponse });
  if (error) {
    const migration = ["PGRST202", "42883", "PGRST204", "42703"].includes(error.code ?? "");
    return { erreur: migration ? "Fais d’abord la mise à jour de la base : fichier 0054_reponse_avis.sql (voir le guide)." : "Ça n’a pas fonctionné. Réessaie." };
  }
  if (reponse && !avant.reponse) {
    const clienteId = avant.cliente_id;
    after(async () => {
      try {
        await envoyerPushCliente(createAdminClient(), clienteId, { titre: "Je t’ai répondu 💌", texte: reponse.length > 140 ? `${reponse.slice(0, 137)}…` : reponse, url: "/avis" });
      } catch {
        // la réponse reste visible dans « Mes témoignages » même si la notification échoue
      }
    });
  }
  revalidatePath("/coach/avis");
  revalidatePath("/avis");
  return reponse ? { succes: avant.reponse ? "Réponse modifiée ✓" : "Réponse envoyée 💌", reponse } : { succes: "Réponse retirée.", reponse: null };
}

/** Récompense de parrainage donnée (gérée à la main par la coach). */
export async function marquerRecompense(demandeId: string, donnee: boolean): Promise<EtatAvisCoach> {
  const session = await sessionCoach();
  if (!session) return { erreur: SESSION_PERDUE };
  if (!UUID.test(demandeId)) return { erreur: "Inscription introuvable." };
  const { data, error } = await session.supabase
    .from("demandes_inscription")
    .update({ recompense_donnee: donnee })
    .eq("id", demandeId)
    .select("marraine_id")
    .maybeSingle();
  if (error) return { erreur: "Ça n’a pas fonctionné. Réessaie." };
  if (data?.marraine_id) revalidatePath(`/coach/clientes/${data.marraine_id}`);
  return { succes: donnee ? "Récompense notée ✓" : "Récompense retirée." };
}

/** Lien du formulaire d'inscription (pour les liens de parrainage des clientes). */
export async function enregistrerLienInscription(_e: EtatAvisCoach, formData: FormData): Promise<EtatAvisCoach> {
  const session = await sessionCoach();
  if (!session) return { erreur: SESSION_PERDUE };
  const brut = String(formData.get("lien_inscription") ?? "").trim();
  let lien: string | null = null;
  if (brut) {
    try {
      const u = new URL(brut);
      if (u.protocol !== "https:") throw new Error();
      lien = u.toString();
    } catch {
      return { erreur: "Le lien doit commencer par https://" };
    }
  }
  const { error } = await session.supabase.from("reglages").update({ lien_inscription: lien }).eq("id", true);
  if (error) return { erreur: "L’enregistrement a échoué. As-tu fait la mise à jour 0039 ?" };
  revalidatePath("/coach/reglages");
  return { succes: "Enregistré ✓" };
}
