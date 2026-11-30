import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { jourParisDe } from "./programme-sportif";
import { finDuMois, moisPrecedent, motDuBilan, statsDuMois, type DonneesBilanMois, type JourJournal } from "./bilan-mois";

export type BilanMois = {
  mois: string;
  donnees: DonneesBilanMois;
  mot: string | null;
  objectif: string | null;
  vu_le: string | null;
};

const num = (v: unknown) => (v === null || v === undefined ? null : Number(v));

/**
 * Calcule le bilan d'un mois pour une abonnée (clé secrète : lu côté serveur seulement).
 * Lit le journal (énergie, sommeil, pas, eau ; jamais le poids), les séances faites et les défis réussis,
 * sur le mois et le mois d'avant, et l'objectif qu'elle s'était fixé.
 */
export async function calculerBilanMois(admin: SupabaseClient, clienteId: string, prenom: string, mois: string) {
  const avant = moisPrecedent(mois);
  const fin = finDuMois(mois);
  const [{ data: journal }, { data: seances }, { data: defis }, { data: objectif }] = await Promise.all([
    admin.from("journal_quotidien").select("jour, energie, sommeil, pas, hydratation").eq("cliente_id", clienteId).gte("jour", avant).lte("jour", fin).limit(100),
    admin.from("seances_faites").select("faite_le").eq("cliente_id", clienteId).gte("faite_le", `${avant}T00:00:00Z`).lte("faite_le", `${fin}T23:59:59Z`).limit(500),
    admin.from("defis_participations").select("reussi_le").eq("cliente_id", clienteId).not("reussi_le", "is", null).gte("reussi_le", `${avant}T00:00:00Z`),
    admin.from("bilans_mois").select("objectif").eq("cliente_id", clienteId).eq("mois", avant).maybeSingle<{ objectif: string | null }>(),
  ]);
  const jours: JourJournal[] = (journal ?? []).map((j) => ({ jour: j.jour as string, energie: num(j.energie), sommeil: num(j.sommeil), pas: num(j.pas), hydratation: num(j.hydratation) }));
  const entrees = {
    journal: jours,
    seances: (seances ?? []).map((s) => jourParisDe(s.faite_le as string)),
    defisReussis: (defis ?? []).map((d) => jourParisDe(d.reussi_le as string)),
  };
  const donnees: DonneesBilanMois = { actuel: statsDuMois(mois, entrees), precedent: statsDuMois(avant, entrees), objectifPrecedent: objectif?.objectif ?? null };
  return { cliente_id: clienteId, mois, donnees, mot: motDuBilan(donnees, prenom) };
}

/** Crée le bilan du mois s'il n'existe pas encore. Renvoie true s'il vient d'être créé. */
export async function assurerBilanMois(admin: SupabaseClient, clienteId: string, prenom: string, mois: string): Promise<boolean> {
  const { data: existe, error } = await admin.from("bilans_mois").select("mois").eq("cliente_id", clienteId).eq("mois", mois).maybeSingle();
  if (error || existe) return false; // mise à jour 0052 pas encore faite, ou déjà prêt
  const ligne = await calculerBilanMois(admin, clienteId, prenom, mois);
  const { data } = await admin.from("bilans_mois").upsert(ligne, { onConflict: "cliente_id,mois", ignoreDuplicates: true }).select("mois");
  return Boolean(data?.length);
}

/** Ses bilans du mois (le plus récent d'abord). null si la mise à jour 0052 n'est pas faite. */
export async function lireBilansMois(supabase: SupabaseClient, clienteId: string): Promise<BilanMois[] | null> {
  const { data, error } = await supabase
    .from("bilans_mois")
    .select("mois, donnees, mot, objectif, vu_le")
    .eq("cliente_id", clienteId)
    .order("mois", { ascending: false })
    .limit(24)
    .returns<BilanMois[]>();
  return error ? null : (data ?? []);
}
