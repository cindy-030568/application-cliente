"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { aujourdhuiParis } from "@/lib/bilan";
import { defisDepartAAjouter, lireDefisDepart, lireFormulaireDefi } from "@/lib/defis";
import depart from "../../../../data/defis-depart.json";
import { SESSION_PERDUE, UUID, sessionCoach } from "../clientes/verification";

export type EtatDefi = { erreur?: string; succes?: string; id?: string };
const MIGRATION = "Fais d’abord la mise à jour de la base : fichier 0042_defis.sql (voir le guide).";
const erreurBase = (code?: string) =>
  ["42P01", "PGRST205", "42703", "PGRST204"].includes(code ?? "") ? MIGRATION : code === "23514" ? "Vérifie l’objectif et les dates du défi." : "L’enregistrement a échoué. Réessaie.";

function rafraichir(id?: string | null) {
  revalidatePath("/coach/defis");
  if (id) revalidatePath(`/coach/defis/${id}`);
  revalidatePath("/defis");
  revalidatePath("/");
  revalidatePath("/espace/bouger");
  revalidatePath("/espace");
}

/** Crée ou modifie un défi. */
export async function enregistrerDefi(id: string | null, _e: EtatDefi, formData: FormData): Promise<EtatDefi> {
  const session = await sessionCoach();
  if (!session) return { erreur: SESSION_PERDUE };
  if (id && !UUID.test(id)) return { erreur: "Défi introuvable." };
  const champ = (n: string) => String(formData.get(n) ?? "");
  const r = lireFormulaireDefi({
    titre: champ("titre"),
    description: champ("description"),
    type: champ("type"),
    seuil: champ("seuil"),
    objectif: champ("objectif"),
    debut: champ("debut"),
    fin: champ("fin"),
    audience: champ("audience"),
    pour_abonnees: formData.get("pour_abonnees") as string | null,
  });
  if (!r.valeurs) return { erreur: r.erreur };
  const valeurs = { ...r.valeurs, ...(id ? {} : { publie: formData.get("publie") === "on" }) };
  const { supabase } = session;
  // Avant la mise à jour 0046, la colonne « pour_abonnees » n'existe pas encore.
  const sansAbonnees = (e: { code?: string } | null) => e?.code === "PGRST204" || e?.code === "42703";
  const valeurs0042 = { ...valeurs };
  delete valeurs0042.pour_abonnees;
  if (id) {
    let { error } = await supabase.from("defis").update(valeurs).eq("id", id);
    if (sansAbonnees(error)) ({ error } = await supabase.from("defis").update(valeurs0042).eq("id", id));
    if (error) return { erreur: erreurBase(error.code) };
    rafraichir(id);
    return { succes: "Défi enregistré ✓", id };
  }
  let { data, error } = await supabase.from("defis").insert(valeurs).select("id").single();
  if (sansAbonnees(error)) ({ data, error } = await supabase.from("defis").insert(valeurs0042).select("id").single());
  if (error || !data) return { erreur: erreurBase(error?.code) };
  rafraichir(data.id as string);
  return { succes: "Défi créé ✓", id: data.id as string };
}

export async function publierDefi(id: string, publie: boolean): Promise<EtatDefi> {
  const session = await sessionCoach();
  if (!session) return { erreur: SESSION_PERDUE };
  if (!UUID.test(id)) return { erreur: "Défi introuvable." };
  const { error } = await session.supabase.from("defis").update({ publie }).eq("id", id);
  if (error) return { erreur: erreurBase(error.code) };
  rafraichir(id);
  return { succes: publie ? "Publié ✓ Tes clientes le voient." : "Repassé en brouillon." };
}

export async function supprimerDefi(id: string): Promise<EtatDefi> {
  const session = await sessionCoach();
  if (!session) return { erreur: SESSION_PERDUE };
  if (!UUID.test(id)) return { erreur: "Défi introuvable." };
  const { error } = await session.supabase.from("defis").delete().eq("id", id);
  if (error) return { erreur: erreurBase(error.code) };
  rafraichir();
  return { succes: "Défi supprimé." };
}

/** Ajoute les défis préparés (data/defis-depart.json) qui ne sont pas encore dans ses défis. */
export async function importerDefisDepart(publier: boolean): Promise<EtatDefi> {
  const session = await sessionCoach();
  if (!session) return { erreur: SESSION_PERDUE };
  const { supabase } = session;
  const { data: existants, error: erreurLecture } = await supabase.from("defis").select("titre");
  if (erreurLecture) return { erreur: erreurBase(erreurLecture.code) };
  const nouveaux = defisDepartAAjouter(lireDefisDepart(depart), existants ?? [], aujourdhuiParis());
  if (!nouveaux.length) return { succes: "Tous les défis préparés sont déjà dans tes défis." };
  const lignes = nouveaux.map((d) => ({ ...d, publie: publier }));
  let { error } = await supabase.from("defis").insert(lignes);
  // Avant la mise à jour 0046, pas de colonne « pour_abonnees » : les défis sont alors pour les clientes en suivi.
  if (error?.code === "PGRST204" || error?.code === "42703")
    ({ error } = await supabase.from("defis").insert(lignes.map((l) => ({ ...l, pour_abonnees: undefined }))));
  if (error) return { erreur: erreurBase(error.code) };
  rafraichir();
  // La carte d'ajout disparaît une fois tout ajouté : la confirmation s'affiche en haut de la page.
  redirect(`/coach/defis?ajoutes=${nouveaux.length}${publier ? "" : "&brouillon=1"}`);
}
