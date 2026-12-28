"use server";

import { revalidatePath } from "next/cache";
import { SESSION_PERDUE, UUID, sessionCoach } from "../../clientes/verification";

export type EtatLu = { erreur?: string; succes?: string };

/** Questionnaire de fin lu : la ligne « Questionnaire de fin reçu » quitte le tableau de bord. */
export async function marquerQuestionnaireFinLu(clienteId: string): Promise<EtatLu> {
  const session = await sessionCoach();
  if (!session) return { erreur: SESSION_PERDUE };
  if (!UUID.test(clienteId)) return { erreur: "Questionnaire introuvable." };
  const { error } = await session.supabase.from("reponses_fin").update({ lu_le: new Date().toISOString() }).eq("cliente_id", clienteId);
  if (error) return { erreur: "Ça n’a pas fonctionné. Réessaie." };
  revalidatePath("/coach");
  revalidatePath("/coach/avis/questionnaires-fin");
  revalidatePath(`/coach/clientes/${clienteId}`);
  return { succes: "Lu ✓" };
}
