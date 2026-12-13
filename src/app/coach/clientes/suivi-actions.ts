"use server";

import { revalidatePath } from "next/cache";
import { verifierCliente } from "./verification";

export type EtatSuivi = { erreur?: string; succes?: string };

export async function reglerSuivi(clienteId: string, _e: EtatSuivi, formData: FormData): Promise<EtatSuivi> {
  const v = await verifierCliente(clienteId);
  if (v.erreur) return { erreur: v.erreur };

  const { error } = await v.supabase
    .from("clientes")
    .update({
      mode_sans_chiffres: formData.get("mode_sans_chiffres") === "on",
      masquer_graph_poids: formData.get("masquer_graph_poids") === "on",
    })
    .eq("id", clienteId);
  if (error) return { erreur: "L’enregistrement a échoué." };
  revalidatePath(`/coach/clientes/${clienteId}`, "layout");
  revalidatePath("/", "layout");
  return { succes: "Réglages du suivi enregistrés." };
}
