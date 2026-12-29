"use server";

import { after } from "next/server";
import { revalidatePath } from "next/cache";
import { envoyerPushCliente } from "@/lib/envoi-rappels";
import { createAdminClient } from "@/lib/supabase/admin";
import { verifierCliente } from "../../verification";

export type EtatReponseObservation = { erreur?: string; succes?: string; reponse?: string | null };
const JOUR = /^\d{4}-\d{2}-\d{2}$/;
const MIGRATION = "Fais d’abord la mise à jour de la base : fichier 0058_reponses_journal.sql (voir le guide).";

/**
 * Ma réponse à une observation de son journal (texte vide : réponse retirée).
 * Elle la lit sous sa journée ; première réponse : notification sur son téléphone.
 */
export async function repondreObservation(clienteId: string, jour: string, texte: string): Promise<EtatReponseObservation> {
  const session = await verifierCliente(clienteId);
  if (session.erreur) return { erreur: session.erreur };
  if (!JOUR.test(jour)) return { erreur: "Journée introuvable." };
  const reponse = texte.trim();
  if (reponse.length > 2000) return { erreur: "Ta réponse est un peu longue (2 000 caractères au plus)." };
  const table = session.supabase.from("reponses_journal");
  const { data: avant, error: sansTable } = await table.select("texte").eq("cliente_id", clienteId).eq("jour", jour).maybeSingle<{ texte: string }>();
  if (sansTable) return { erreur: MIGRATION };
  const { error } = reponse
    ? await session.supabase
        .from("reponses_journal")
        .upsert({ cliente_id: clienteId, jour, texte: reponse, repondu_le: new Date().toISOString(), vue_le: null }, { onConflict: "cliente_id,jour" })
    : await session.supabase.from("reponses_journal").delete().eq("cliente_id", clienteId).eq("jour", jour);
  if (error) return { erreur: "Ça n’a pas fonctionné. Réessaie." };
  if (reponse && !avant) {
    after(async () => {
      try {
        await envoyerPushCliente(createAdminClient(), clienteId, {
          titre: "Je t’ai répondu 💌",
          texte: reponse.length > 140 ? `${reponse.slice(0, 137)}…` : reponse,
          url: "/suivi/journal#mes-reponses",
        });
      } catch {
        // la réponse reste visible dans son journal même si la notification échoue
      }
    });
  }
  revalidatePath(`/coach/clientes/${clienteId}/suivi`);
  revalidatePath("/suivi/journal");
  return reponse ? { succes: avant ? "Réponse modifiée ✓" : "Réponse envoyée 💌", reponse } : { succes: "Réponse retirée.", reponse: null };
}
