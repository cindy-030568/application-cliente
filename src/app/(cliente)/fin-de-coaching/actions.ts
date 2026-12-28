"use server";

import { after } from "next/server";
import { revalidatePath } from "next/cache";
import { exigerCliente } from "@/lib/auth";
import { notifierCoach } from "@/lib/notifications-coach";
import { lireSuiviSport } from "@/lib/paiements-serveur";
import { lireQuestionnaire, questionsPourCliente } from "@/lib/questionnaire";
import { chargerQuestionsFin } from "@/lib/questionnaire-serveur";

export type EtatQuestionnaireFin = { erreur?: string; manquantes?: string[]; envoye?: boolean };

/** La cliente envoie son questionnaire de fin de coaching (une seule fois). */
export async function envoyerQuestionnaireFin(formData: FormData): Promise<EtatQuestionnaireFin> {
  const { supabase, profil } = await exigerCliente();
  const [questions, sport] = await Promise.all([chargerQuestionsFin(supabase), lireSuiviSport(supabase, profil.id)]);
  const lu = lireQuestionnaire(questionsPourCliente(questions, sport !== false), formData as unknown as { get: (k: string) => string | null; getAll: (k: string) => string[] }, []);
  if (lu.manquantes.length) return { erreur: "Il manque quelques réponses (marquées d’un astérisque).", manquantes: lu.manquantes };
  if (!lu.reponses.length) return { erreur: "Réponds au moins à une question avant d’envoyer 💛" };
  const { data, error } = await supabase.rpc("envoyer_questionnaire_fin", { p_reponses: lu.reponses });
  if (error) return { erreur: "Tes réponses n’ont pas pu être envoyées. Réessaie dans un instant." };
  if (data === true) {
    const prenom = profil.prenom;
    after(() => notifierCoach({ type: "questionnaire_fin", clienteId: profil.id, prenom }));
  }
  revalidatePath("/fin-de-coaching");
  revalidatePath("/");
  return { envoye: true };
}
