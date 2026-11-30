"use server";

import { revalidatePath } from "next/cache";
import { exigerAbonnee } from "@/lib/auth";
import { lireObjectif } from "@/lib/bilan-mois";

export type EtatObjectif = { erreur?: string; succes?: string; objectif?: string };

const MOIS = /^\d{4}-\d{2}-01$/;

/** Son objectif pour le mois qui suit ce bilan (elle peut le changer quand elle veut). */
export async function choisirObjectif(mois: string, brut: string): Promise<EtatObjectif> {
  const { supabase, profil } = await exigerAbonnee();
  if (!MOIS.test(mois)) return { erreur: "Bilan introuvable." };
  const r = lireObjectif(brut);
  if (!r.objectif) return { erreur: r.erreur };
  const maintenant = new Date().toISOString();
  const { data, error } = await supabase
    .from("bilans_mois")
    .update({ objectif: r.objectif, objectif_le: maintenant, vu_le: maintenant })
    .eq("cliente_id", profil.id)
    .eq("mois", mois)
    .select("mois");
  if (error || !data?.length) return { erreur: "Ça n’a pas fonctionné. Réessaie dans un instant." };
  revalidatePath("/espace");
  revalidatePath("/espace/bilan-du-mois");
  return { succes: "C’est noté, je crois en toi 💪", objectif: r.objectif };
}

/** Bilan ouvert : il n'est plus « nouveau ». */
export async function marquerBilanVu(mois: string) {
  const { supabase, profil } = await exigerAbonnee();
  if (!MOIS.test(mois)) return;
  await supabase.from("bilans_mois").update({ vu_le: new Date().toISOString() }).eq("cliente_id", profil.id).eq("mois", mois).is("vu_le", null);
}
