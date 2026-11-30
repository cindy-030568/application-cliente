"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { envoyerPushCliente } from "@/lib/envoi-rappels";
import { lireFormulaireTheme, lireFormulaireVisio } from "@/lib/lien-coach";
import { createAdminClient } from "@/lib/supabase/admin";
import { SESSION_PERDUE, UUID, sessionCoach } from "../clientes/verification";

export type EtatLien = { erreur?: string; succes?: string; id?: string };
const MIGRATION = "Fais d’abord la mise à jour de la base : fichier 0050_lien_coach.sql (voir le guide).";
const erreurBase = (code?: string) => (["42P01", "PGRST205", "42703", "PGRST204"].includes(code ?? "") ? MIGRATION : "L’enregistrement a échoué. Réessaie.");

function rafraichir() {
  revalidatePath("/coach/lien", "layout");
  revalidatePath("/avec-cindy");
  revalidatePath("/espace/avec-cindy");
  revalidatePath("/");
  revalidatePath("/espace");
}

// ---------------------------------------------------------------- Thème du mois

export async function enregistrerTheme(mois: string, _e: EtatLien, formData: FormData): Promise<EtatLien> {
  const session = await sessionCoach();
  if (!session) return { erreur: SESSION_PERDUE };
  const r = lireFormulaireTheme({
    mois,
    titre: String(formData.get("titre") ?? ""),
    intro: String(formData.get("intro") ?? ""),
    actions: String(formData.get("actions") ?? ""),
    audio_id: String(formData.get("audio_id") ?? ""),
    ressource_ids: formData.getAll("ressource_ids").map(String),
    recette_ids: formData.getAll("recette_ids").map(String),
  });
  if (!r.valeurs) return { erreur: r.erreur };
  const publie = formData.get("publie") === "on";
  const ligne = { ...r.valeurs, publie, maj_le: new Date().toISOString() };
  // Retouché par la coach : ce n'est plus un thème automatique.
  let { error } = await session.supabase.from("themes_mois").upsert({ ...ligne, auto: false }, { onConflict: "mois" });
  if (error && ["42703", "PGRST204"].includes(error.code ?? "")) ({ error } = await session.supabase.from("themes_mois").upsert(ligne, { onConflict: "mois" }));
  if (error) return { erreur: erreurBase(error.code) };
  rafraichir();
  return { succes: publie ? "Thème enregistré et publié ✓ Tes clientes le voient." : "Thème enregistré (brouillon) ✓" };
}

// ---------------------------------------------------------------- Visios

export async function enregistrerVisio(id: string | null, _e: EtatLien, formData: FormData): Promise<EtatLien> {
  const session = await sessionCoach();
  if (!session) return { erreur: SESSION_PERDUE };
  if (id && !UUID.test(id)) return { erreur: "Visio introuvable." };
  const champ = (n: string) => String(formData.get(n) ?? "");
  const r = lireFormulaireVisio({ jour: champ("jour"), heure: champ("heure"), duree: champ("duree"), titre: champ("titre"), description: champ("description"), lien: champ("lien"), replay: champ("replay") });
  if (!r.valeurs) return { erreur: r.erreur };
  const publie = formData.get("publie") === "on";
  const { supabase } = session;
  if (id) {
    // Nouvelle date : les rappels repartiront.
    const { data: avant } = await supabase.from("visios").select("debut").eq("id", id).maybeSingle<{ debut: string }>();
    const memeDate = avant && new Date(avant.debut).getTime() === new Date(r.valeurs.debut).getTime();
    const { error } = await supabase
      .from("visios")
      .update({ ...r.valeurs, publie, ...(memeDate ? {} : { rappel_veille_le: null, rappel_heure_le: null }) })
      .eq("id", id);
    if (error) return { erreur: erreurBase(error.code) };
    rafraichir();
    return { succes: "Visio enregistrée ✓", id };
  }
  const { data, error } = await supabase.from("visios").insert({ ...r.valeurs, publie }).select("id").single<{ id: string }>();
  if (error || !data) return { erreur: erreurBase(error?.code) };
  rafraichir();
  return { succes: publie ? "Visio créée et publiée ✓ Tes clientes seront prévenues la veille et 1 h avant." : "Visio créée (brouillon) ✓", id: data.id };
}

export async function supprimerVisio(id: string): Promise<EtatLien> {
  const session = await sessionCoach();
  if (!session) return { erreur: SESSION_PERDUE };
  if (!UUID.test(id)) return { erreur: "Visio introuvable." };
  const { error } = await session.supabase.from("visios").delete().eq("id", id);
  if (error) return { erreur: erreurBase(error.code) };
  rafraichir();
  return { succes: "Visio supprimée." };
}

// ---------------------------------------------------------------- Questions

const STATUTS = ["publiee", "visio", "privee"] as const;

/** Répond à une question : publiée pour toutes (anonyme), « en visio », ou en privé. La membre est prévenue. */
export async function repondreQuestion(id: string, _e: EtatLien, formData: FormData): Promise<EtatLien> {
  const session = await sessionCoach();
  if (!session) return { erreur: SESSION_PERDUE };
  if (!UUID.test(id)) return { erreur: "Question introuvable." };
  const statut = String(formData.get("statut") ?? "") as (typeof STATUTS)[number];
  if (!STATUTS.includes(statut)) return { erreur: "Choisis comment tu réponds." };
  const reponse = String(formData.get("reponse") ?? "").trim().slice(0, 5000) || null;
  if (statut !== "visio" && !reponse) return { erreur: "Écris ta réponse avant de l’envoyer." };
  const { data, error } = await session.supabase
    .from("questions_cindy")
    .update({ statut, reponse, repondu_le: new Date().toISOString(), vu_le: null })
    .eq("id", id)
    .select("cliente_id")
    .maybeSingle<{ cliente_id: string }>();
  if (error) return { erreur: erreurBase(error.code) };
  if (!data) return { erreur: "Question introuvable." };
  const clienteId = data.cliente_id;
  if (process.env.SUPABASE_SECRET_KEY) {
    after(async () => {
      try {
        const admin = createAdminClient();
        const { data: c } = await admin.from("clientes").select("formule").eq("id", clienteId).maybeSingle<{ formule: string }>();
        await envoyerPushCliente(admin, clienteId, {
          titre: "J’ai répondu à ta question 💬",
          texte: statut === "visio" ? "J’y réponds pendant la visio du mois 🎥" : "Ma réponse t’attend dans « Avec Cindy ».",
          url: c?.formule === "abonnement" ? "/espace/avec-cindy" : "/avec-cindy",
        });
      } catch {}
    });
  }
  rafraichir();
  return { succes: statut === "publiee" ? "Réponse publiée ✓ Toutes la voient (sans savoir qui a posé la question)." : statut === "visio" ? "Notée pour la visio ✓ Elle est prévenue." : "Réponse envoyée en privé ✓" };
}

export async function supprimerQuestion(id: string): Promise<EtatLien> {
  const session = await sessionCoach();
  if (!session) return { erreur: SESSION_PERDUE };
  if (!UUID.test(id)) return { erreur: "Question introuvable." };
  const { error } = await session.supabase.from("questions_cindy").delete().eq("id", id);
  if (error) return { erreur: erreurBase(error.code) };
  rafraichir();
  return { succes: "Question supprimée." };
}
