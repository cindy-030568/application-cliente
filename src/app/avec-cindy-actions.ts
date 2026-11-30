"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { lireSession } from "@/lib/auth";
import { lireQuestion } from "@/lib/lien-coach";
import { notifierCoach } from "@/lib/notifications-coach";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SESSION_EXPIREE = "Ta session a expiré. Reconnecte-toi, puis réessaie.";
const MIGRATION = "Cette partie arrive très vite : une mise à jour de l’appli est en cours.";
export type EtatAvecCindy = { erreur?: string; succes?: string };

async function session() {
  const s = await lireSession();
  return s && s.profil.role === "cliente" ? s : null;
}

function rafraichir() {
  revalidatePath("/avec-cindy");
  revalidatePath("/espace/avec-cindy");
  revalidatePath("/");
  revalidatePath("/espace");
}

/** Coche (ou décoche) une action du thème du mois. Privé : personne d'autre ne le voit. */
export async function basculerActionTheme(themeId: string, action: number, fait: boolean): Promise<EtatAvecCindy> {
  const s = await session();
  if (!s) return { erreur: SESSION_EXPIREE };
  if (!UUID.test(themeId) || !Number.isInteger(action) || action < 0 || action > 4) return { erreur: "Action introuvable." };
  const { error } = fait
    ? await s.supabase.from("themes_actions_faites").upsert({ cliente_id: s.profil.id, theme_id: themeId, action }, { onConflict: "cliente_id,theme_id,action", ignoreDuplicates: true })
    : await s.supabase.from("themes_actions_faites").delete().eq("cliente_id", s.profil.id).eq("theme_id", themeId).eq("action", action);
  if (error) return { erreur: "Ça n’a pas fonctionné. Réessaie." };
  rafraichir();
  return {};
}

/** « Ma question à Cindy » : une question par mois. */
export async function poserQuestion(_e: EtatAvecCindy, formData: FormData): Promise<EtatAvecCindy> {
  const s = await session();
  if (!s) return { erreur: SESSION_EXPIREE };
  const { question, erreur } = lireQuestion(String(formData.get("question") ?? ""));
  if (!question) return { erreur };
  const { error } = await s.supabase.from("questions_cindy").insert({ cliente_id: s.profil.id, question });
  if (error) {
    if (error.code === "23505") return { erreur: "Tu as déjà posé ta question ce mois-ci : la prochaine, ce sera le mois prochain 💛" };
    if (["42P01", "PGRST205"].includes(error.code ?? "")) return { erreur: MIGRATION };
    return { erreur: "Ta question n’a pas pu être envoyée. Réessaie." };
  }
  const clienteId = s.profil.id;
  after(() => notifierCoach({ type: "question", clienteId }));
  rafraichir();
  return { succes: "Question envoyée ✓ Je te réponds très vite." };
}

/** Retire sa question tant que la coach n'y a pas répondu. */
export async function retirerQuestion(id: string): Promise<EtatAvecCindy> {
  const s = await session();
  if (!s) return { erreur: SESSION_EXPIREE };
  if (!UUID.test(id)) return { erreur: "Question introuvable." };
  const { error } = await s.supabase.from("questions_cindy").delete().eq("id", id).eq("cliente_id", s.profil.id).eq("statut", "en_attente");
  if (error) return { erreur: "Ça n’a pas fonctionné. Réessaie." };
  rafraichir();
  return {};
}

export async function marquerReponseVue(id: string) {
  const s = await session();
  if (!s || !UUID.test(id)) return;
  await s.supabase.rpc("marquer_reponse_vue", { p_question: id });
}
