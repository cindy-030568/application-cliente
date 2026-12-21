import type { Metadata } from "next";
import Link from "next/link";
import { IconeRetour } from "@/components/icones";
import { TableauJours } from "@/components/journal/tableau-jours";
import { exigerAbonnee } from "@/lib/auth";
import { aujourdhuiParis } from "@/lib/bilan";
import { afficherCase, colonnesJournal, joursDuTableau } from "@/lib/journal-colonnes";
import { lireJournal } from "@/lib/journal-serveur";

export const metadata: Metadata = { title: "Remplir plusieurs jours" };

const jourCourt = new Intl.DateTimeFormat("fr-FR", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });

/** Journal simple de l'abonnée en tableau : les 14 derniers jours, une mesure pour tous les jours d'un coup. */
export default async function PlusieursJoursAbonnee() {
  const { supabase, profil, fiche } = await exigerAbonnee();
  const auj = aujourdhuiParis();
  const jours = joursDuTableau(auj, null);
  const [entrees, { data: energies }] = await Promise.all([
    lireJournal(supabase, profil.id),
    // L'énergie est lue à part (elle n'est pas dans le journal des clientes en suivi).
    supabase
      .from("journal_quotidien")
      .select("jour, energie")
      .eq("cliente_id", profil.id)
      .gte("jour", jours[0])
      .returns<{ jour: string; energie: number | null }[]>(),
  ]);
  const colonnes = colonnesJournal({ simple: true, sansChiffres: fiche.mode_sans_chiffres });
  const parJour = new Map((entrees ?? []).map((e) => [e.jour, e as unknown as Record<string, number | null>]));
  const energieParJour = new Map((energies ?? []).map((e) => [e.jour, e.energie]));
  const initiales: Record<string, string> = {};
  for (const j of jours) {
    const e = parJour.get(j);
    for (const c of colonnes) {
      const v = afficherCase(c.cle, c.cle === "energie" ? energieParJour.get(j) : e?.[c.cle]);
      if (v) initiales[`${j}|${c.cle}`] = v;
    }
  }
  return (
    <div className="pt-encoche flex flex-col gap-5 px-5 pb-6">
      <Link href="/espace/journal" className="inline-flex items-center gap-1 text-[15px] text-texte-2">
        <IconeRetour className="size-5" /> Mon journal
      </Link>
      <div>
        <h1 className="font-titre text-[30px] font-bold leading-tight">Remplir plusieurs jours</h1>
        <p className="text-[15px] text-texte-2">
          Tes {jours.length} derniers jours en tableau : recopie une mesure pour tous les jours d’un coup (tes pas, puis ton sommeil…), comme dans un
          tableur. Les cases vides restent vides, et ce que tu as déjà noté est gardé.
        </p>
      </div>
      {/* Sur ordinateur, le tableau prend plus de place que la colonne de l'appli. */}
      <div className="md:relative md:left-1/2 md:w-[min(60rem,calc(100vw-4rem))] md:-translate-x-1/2">
        <TableauJours
          lignes={jours.map((j) => ({ jour: j, libelle: jourCourt.format(new Date(`${j}T00:00:00Z`)), aujourdhui: j === auj }))}
          colonnes={colonnes}
          initiales={initiales}
        />
      </div>
      <p className="text-[13px] text-texte-2">
        Astuce : la touche « Entrée » passe au jour suivant. Sur ordinateur, tu peux aussi coller une colonne copiée depuis Excel. Ton journal reste
        privé : moi-même, je ne le vois pas.
      </p>
    </div>
  );
}
