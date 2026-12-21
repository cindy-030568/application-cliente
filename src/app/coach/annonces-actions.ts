"use server";

import { revalidatePath } from "next/cache";
import { confirmationAnnonce, lienAbonnee, lireAudience } from "@/lib/annonces";
import { envoyerAnnonce } from "@/lib/envoi-rappels";
import { createAdminClient } from "@/lib/supabase/admin";
import { SESSION_PERDUE, UUID, sessionCoach } from "./clientes/verification";

export type EtatAnnonce = { erreur?: string; succes?: string };
const LIENS = ["/communaute", "/suivi/journal", "/recettes", "/ressources", "/suivi"];

export async function publierAnnonce(_e: EtatAnnonce, formData: FormData): Promise<EtatAnnonce> {
  const session = await sessionCoach();
  if (!session) return { erreur: SESSION_PERDUE };
  const texte = String(formData.get("texte") ?? "").trim().slice(0, 300);
  const lienBrut = String(formData.get("lien") ?? "");
  const lien = LIENS.includes(lienBrut) ? lienBrut : null;
  const audience = lireAudience(formData.get("audience"));
  if (!texte) return { erreur: "Écris ton message." };
  let { error } = await session.supabase.from("annonces").insert({ texte, lien, audience });
  // Avant la mise à jour 0055 (pas de colonne « audience ») : seul l'envoi aux clientes en suivi est possible.
  const sansColonne = error && (error.code === "PGRST204" || error.code === "42703");
  if (sansColonne && audience !== "coachees") {
    return { erreur: "Pour écrire aussi à tes abonnées, fais d’abord la mise à jour 0055 dans Supabase (ou choisis « Mes clientes en suivi »)." };
  }
  if (sansColonne) ({ error } = await session.supabase.from("annonces").insert({ texte, lien }));
  if (error) return { erreur: "L’annonce n’a pas pu être publiée. As-tu fait la mise à jour 0014 dans Supabase ?" };
  let notif = { clientes: 0, notifications: 0 };
  if (formData.get("notifier") === "on" && process.env.SUPABASE_SECRET_KEY) {
    try {
      notif = await envoyerAnnonce(createAdminClient(), texte, lien ?? "/", { audience, urlAbonnee: lienAbonnee(lien) ?? "/espace" });
    } catch {
      /* le bandeau est publié même si l'envoi échoue */
    }
  }
  revalidatePath("/coach");
  revalidatePath("/");
  revalidatePath("/espace");
  return { succes: confirmationAnnonce(audience, formData.get("notifier") === "on", notif.clientes) };
}

export async function retirerAnnonce(id: string): Promise<EtatAnnonce> {
  const session = await sessionCoach();
  if (!session) return { erreur: SESSION_PERDUE };
  if (!UUID.test(String(id))) return { erreur: "Annonce introuvable." };
  await session.supabase.from("annonces").update({ expire_le: new Date().toISOString() }).eq("id", id);
  revalidatePath("/coach");
  revalidatePath("/");
  revalidatePath("/espace");
  return {};
}
