"use server";

import { revalidatePath } from "next/cache";
import { SESSION_PERDUE, UUID, sessionCoach } from "../clientes/verification";
import { texteAnonymiseDuBilan } from "@/lib/bilan-claude-serveur";
import { brouillonConfigure, proposerBrouillon } from "@/lib/brouillon-claude";
import { after } from "next/server";
import { envoyerPushCliente } from "@/lib/envoi-rappels";
import { createAdminClient } from "@/lib/supabase/admin";

export type EtatRetour = { erreur?: string; succes?: string };

export async function enregistrerRetour(bilanId: string, _e: EtatRetour, formData: FormData): Promise<EtatRetour> {
  const session = await sessionCoach();
  if (!session) return { erreur: SESSION_PERDUE };
  if (!UUID.test(bilanId)) return { erreur: "Bilan introuvable." };
  const contenu = String(formData.get("contenu") ?? "").trim().slice(0, 5000);
  if (!contenu) return { erreur: "Écris ton retour avant de l’envoyer." };

  const { data: bilan } = await session.supabase.from("bilans").select("cliente_id").eq("id", bilanId).maybeSingle();
  if (!bilan) return { erreur: "Bilan introuvable." };

  // Un retour modifié redevient « non lu » pour la cliente.
  const { error } = await session.supabase
    .from("retours_bilan")
    .upsert({ bilan_id: bilanId, contenu, lu_le: null }, { onConflict: "bilan_id" });
  if (error) return { erreur: "Le retour n’a pas pu être envoyé." };

  revalidatePath("/coach/bilans");
  revalidatePath("/coach");
  revalidatePath(`/coach/bilans/${bilanId}`);
  revalidatePath(`/coach/clientes/${bilan.cliente_id}/suivi`);
  revalidatePath("/suivi");
  return { succes: "Retour envoyé. Elle le verra à sa prochaine ouverture de l’app." };
}

/**
 * Brouillon de réponse par Claude (si la coach l'a activé et que la clé est configurée).
 * Le texte envoyé est recalculé ici, sur le serveur : c'est exactement le texte anonymisé de « Copier pour Claude ».
 * Le prénom ne quitte jamais le serveur : il remplace « [prénom] » dans le brouillon renvoyé à la coach.
 */
export async function proposerBrouillonRetour(bilanId: string): Promise<{ texte?: string; erreur?: string }> {
  const session = await sessionCoach();
  if (!session) return { erreur: SESSION_PERDUE };
  if (!UUID.test(bilanId)) return { erreur: "Bilan introuvable." };
  const { data: reglage } = await session.supabase.from("reglages").select("brouillon_claude").maybeSingle<{ brouillon_claude: boolean }>();
  if (!reglage?.brouillon_claude || !brouillonConfigure()) return { erreur: "Les brouillons Claude ne sont pas activés (Réglages)." };
  const anonyme = await texteAnonymiseDuBilan(session.supabase, bilanId);
  if (!anonyme) return { erreur: "Bilan introuvable." };
  const r = await proposerBrouillon(anonyme.texte);
  if ("erreur" in r) return r;
  return { texte: r.texte.replaceAll("[prénom]", anonyme.prenom || "toi") };
}

const MIGRATION_ROUVRIR = "Fais d’abord la mise à jour de la base : fichier 0048_bilan_rouvert.sql (voir le guide).";

function rafraichirBilan(bilanId: string, clienteId: string) {
  revalidatePath("/coach/bilans");
  revalidatePath("/coach");
  revalidatePath(`/coach/bilans/${bilanId}`);
  revalidatePath(`/coach/clientes/${clienteId}/suivi`);
  revalidatePath("/suivi");
  revalidatePath(`/suivi/${bilanId}`);
  revalidatePath("/");
}

/**
 * Rouvre un bilan envoyé pour que la cliente le complète (bilan validé trop vite…).
 * Elle est prévenue (notification) et voit « Complète ton bilan » sur son accueil.
 */
export async function rouvrirBilan(bilanId: string, motBrut: string): Promise<EtatRetour> {
  const session = await sessionCoach();
  if (!session) return { erreur: SESSION_PERDUE };
  if (!UUID.test(bilanId)) return { erreur: "Bilan introuvable." };
  const mot = String(motBrut ?? "").trim().slice(0, 500) || null;
  const { data: bilan, error } = await session.supabase
    .from("bilans")
    .update({ rouvert_le: new Date().toISOString(), rouvert_mot: mot, complete_le: null })
    .eq("id", bilanId)
    .select("cliente_id")
    .maybeSingle<{ cliente_id: string }>();
  if (error) return { erreur: ["42703", "PGRST204"].includes(error.code) ? MIGRATION_ROUVRIR : "Le bilan n’a pas pu être rouvert." };
  if (!bilan) return { erreur: "Bilan introuvable." };
  const clienteId = bilan.cliente_id;
  if (process.env.SUPABASE_SECRET_KEY) {
    after(async () => {
      try {
        await envoyerPushCliente(createAdminClient(), clienteId, {
          titre: "J’ai rouvert ton bilan 📝",
          texte: mot ? (mot.length > 140 ? `${mot.slice(0, 137)}…` : mot) : "Tu peux le compléter, puis me le renvoyer.",
          url: `/suivi/${bilanId}/modifier`,
        });
      } catch {}
    });
  }
  rafraichirBilan(bilanId, clienteId);
  return { succes: "Bilan rouvert ✓ Elle est prévenue et peut le compléter." };
}

/** Annule la réouverture (le bilan redevient tel qu'elle l'avait envoyé). */
export async function annulerReouverture(bilanId: string): Promise<EtatRetour> {
  const session = await sessionCoach();
  if (!session) return { erreur: SESSION_PERDUE };
  if (!UUID.test(bilanId)) return { erreur: "Bilan introuvable." };
  const { data: bilan, error } = await session.supabase
    .from("bilans")
    .update({ rouvert_le: null, rouvert_mot: null, complete_le: null })
    .eq("id", bilanId)
    .select("cliente_id")
    .maybeSingle<{ cliente_id: string }>();
  if (error || !bilan) return { erreur: error && ["42703", "PGRST204"].includes(error.code) ? MIGRATION_ROUVRIR : "Ça n’a pas fonctionné." };
  rafraichirBilan(bilanId, bilan.cliente_id);
  return { succes: "Réouverture annulée." };
}
