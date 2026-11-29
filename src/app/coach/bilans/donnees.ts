import "server-only";
import { exigerCoach } from "@/lib/auth";
import { aujourdhuiParis, alertesCliente, type Alerte } from "@/lib/bilan";
import { listerClientes, type ClienteListe } from "../donnees";

export type BilanFile = {
  id: string;
  cliente_id: string;
  date_mesure: string;
  echeance: string | null;
  envoye_le: string;
  retour: { created_at: string; updated_at?: string } | null;
  nom: string;
  /** Rouvert par la coach pour que la cliente le complète (0048). */
  rouvert_le?: string | null;
  complete_le?: string | null;
};

/** Bilans récents de toutes les clientes, et alertes calculées. */
export async function chargerFile() {
  const { supabase, profil } = await exigerCoach();
  const lire = (colonnes: string) => supabase.from("bilans").select(colonnes).order("envoye_le", { ascending: false }).limit(400);
  const [clientes, premier] = await Promise.all([
    listerClientes(),
    lire("id, cliente_id, date_mesure, echeance, envoye_le, saisi_par, rouvert_le, complete_le, retours_bilan(created_at, updated_at)"),
  ]);
  // Avant la mise à jour 0048 (pas encore de réouverture).
  const { data } = premier.error ? await lire("id, cliente_id, date_mesure, echeance, envoye_le, saisi_par, retours_bilan(created_at, updated_at)") : premier;
  const parId = new Map(clientes.map((c) => [c.id, c]));
  const bilans: (BilanFile & { saisi_par: string | null })[] = ((data ?? []) as unknown as Record<string, unknown>[]).flatMap((b) => {
    const c = parId.get(b.cliente_id as string);
    if (!c || c.statut === "fermee") return [];
    type Retour = { created_at: string; updated_at?: string };
    const r = b.retours_bilan as Retour | Retour[] | null;
    return [
      {
        id: b.id as string,
        cliente_id: b.cliente_id as string,
        date_mesure: b.date_mesure as string,
        echeance: b.echeance as string | null,
        envoye_le: b.envoye_le as string,
        saisi_par: b.saisi_par as string | null,
        retour: Array.isArray(r) ? (r[0] ?? null) : r,
        nom: `${c.profils.prenom} ${c.profils.nom}`.trim(),
        rouvert_le: (b.rouvert_le as string | null | undefined) ?? null,
        complete_le: (b.complete_le as string | null | undefined) ?? null,
      },
    ];
  });

  // À traiter : les bilans (rattachés à une échéance) envoyés par les clientes, sans retour.
  // Les saisies libres et les saisies faites par la coach n'y entrent pas.
  // Un bilan rouvert attend la cliente ; une fois complété, il revient à traiter (même s'il avait déjà un retour).
  const enAttente = (b: BilanFile) => Boolean(b.rouvert_le && !b.complete_le);
  const completeApresRetour = (b: BilanFile) => Boolean(b.complete_le && b.retour && b.complete_le > (b.retour.updated_at ?? b.retour.created_at));
  const aTraiter = bilans
    .filter((b) => !enAttente(b) && ((!b.retour && b.echeance && b.saisi_par !== profil.id) || completeApresRetour(b)))
    .sort((a, b) => (a.complete_le ?? a.envoye_le).localeCompare(b.complete_le ?? b.envoye_le));
  const rouverts = bilans.filter(enAttente);
  const traites = bilans.filter((b) => b.retour && !enAttente(b) && !completeApresRetour(b)).slice(0, 30);

  const auj = aujourdhuiParis();
  const alertes: { cliente: ClienteListe; alerte: Alerte }[] = [];
  for (const c of clientes) {
    const recues = new Set(bilans.filter((b) => b.cliente_id === c.id && b.echeance).map((b) => b.echeance!));
    for (const alerte of alertesCliente(c, recues, auj)) alertes.push({ cliente: c, alerte });
  }
  return { clientes, bilans, aTraiter, traites, rouverts, alertes };
}
