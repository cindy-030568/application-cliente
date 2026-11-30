"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { exigerCoach } from "@/lib/auth";
import { DUREE_CODE_S, empreinte, genererSecret } from "@/lib/connecteur-claude";
import { lireDemande } from "@/lib/connecteur-claude-serveur";
import { createAdminClient } from "@/lib/supabase/admin";

const CHAMPS = ["response_type", "client_id", "redirect_uri", "code_challenge", "code_challenge_method", "state"] as const;

/** La coach autorise (ou refuse) Claude : un code à usage unique (10 min) repart vers Claude. */
export async function repondreAClaude(formData: FormData) {
  const { profil } = await exigerCoach();
  const admin = createAdminClient();
  const params = Object.fromEntries(CHAMPS.map((c) => [c, String(formData.get(c) ?? "")]));
  const { demande, erreur } = await lireDemande(admin, params);
  if (!demande) redirect(`/coach/claude?erreur=${encodeURIComponent(erreur ?? "Demande invalide.")}`);
  const retour = new URL(demande.redirect_uri);
  if (demande.state) retour.searchParams.set("state", demande.state);
  if (formData.get("decision") !== "autoriser") {
    retour.searchParams.set("error", "access_denied");
    redirect(retour.toString());
  }
  const code = genererSecret();
  const { error } = await admin.from("oauth_codes").insert({
    code_hash: empreinte(code),
    client_id: demande.client_id,
    coach_id: profil.id,
    redirect_uri: demande.redirect_uri,
    code_challenge: demande.code_challenge,
    expire_le: new Date(Date.now() + DUREE_CODE_S * 1000).toISOString(),
  });
  if (error) redirect(`/coach/claude?erreur=${encodeURIComponent("L’autorisation n’a pas pu être enregistrée. Réessaie depuis Claude.")}`);
  // Ménage : les codes de plus d'un jour.
  await admin.from("oauth_codes").delete().lt("expire_le", new Date(Date.now() - 24 * 3600 * 1000).toISOString());
  retour.searchParams.set("code", code);
  revalidatePath("/coach/claude");
  redirect(retour.toString());
}

/** Coupe une connexion de Claude (ou toutes) : Claude n'a plus accès, immédiatement. */
export async function couperConnexion(id: string | null): Promise<{ erreur?: string; succes?: string }> {
  const { profil } = await exigerCoach();
  const admin = createAdminClient();
  let requete = admin.from("oauth_jetons").update({ revoque_le: new Date().toISOString() }).eq("coach_id", profil.id).is("revoque_le", null);
  if (id) requete = requete.eq("id", id);
  const { error } = await requete;
  if (error) return { erreur: "Ça n’a pas fonctionné. Réessaie." };
  revalidatePath("/coach/claude");
  return { succes: id ? "Connexion coupée ✓" : "Toutes les connexions sont coupées ✓ Claude n’a plus accès." };
}
