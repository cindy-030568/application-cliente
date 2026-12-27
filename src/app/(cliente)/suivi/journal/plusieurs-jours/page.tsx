import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { IconeRetour } from "@/components/icones";
import { TableauJours } from "@/components/journal/tableau-jours";
import { exigerCliente } from "@/lib/auth";
import { aujourdhuiParis } from "@/lib/bilan";
import {
  afficherCase,
  colonnesJournal,
  joursDuTableau,
} from "@/lib/journal-colonnes";
import { journalActif, lireJournal } from "@/lib/journal-serveur";
import { journalFige } from "@/lib/journal";

export const metadata: Metadata = { title: "Remplir plusieurs jours" };

const jourCourt = new Intl.DateTimeFormat("fr-FR", {
  weekday: "short",
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

/** Le journal en tableau, pour recopier d'un coup plusieurs jours (par exemple depuis l'appli de sa montre). */
export default async function PagePlusieursJours() {
  const { supabase, profil, fiche } = await exigerCliente();
  const [entrees, actif] = await Promise.all([
    lireJournal(supabase, profil.id),
    journalActif(supabase, profil.id),
  ]);
  if (!entrees || !actif) redirect("/suivi");
  const auj = aujourdhuiParis();
  if (journalFige(fiche, auj)) redirect("/suivi/journal");
  const debut =
    fiche.date_debut && fiche.date_debut <= auj ? fiche.date_debut : null;
  const jours = joursDuTableau(auj, debut);
  const colonnes = colonnesJournal({
    simple: false,
    sansChiffres: fiche.mode_sans_chiffres,
  });
  const parJour = new Map(entrees.map((e) => [e.jour, e]));
  const initiales: Record<string, string> = {};
  for (const j of jours) {
    const e = parJour.get(j);
    if (!e) continue;
    for (const c of colonnes) {
      const v = afficherCase(c.cle, e[c.cle]);
      if (v) initiales[`${j}|${c.cle}`] = v;
    }
  }
  return (
    <div className="pt-encoche flex flex-col gap-5 px-5 pb-6">
      <Link
        href="/suivi/journal"
        className="inline-flex items-center gap-1 text-[15px] text-texte-2"
      >
        <IconeRetour className="size-5" /> Mon journal
      </Link>
      <div>
        <h1 className="font-titre text-[30px] font-bold leading-tight">
          Remplir plusieurs jours
        </h1>
        <p className="text-[15px] text-texte-2">
          Tes {jours.length} derniers jours en tableau : recopie une mesure pour
          tous les jours d’un coup (tes pas, puis ton sommeil…), comme dans un
          tableur. Les cases vides restent vides, et ce que tu as déjà noté est
          gardé.
        </p>
      </div>
      {/* Sur ordinateur, le tableau prend plus de place que la colonne de l'appli. */}
      <div className="md:relative md:left-1/2 md:w-[min(60rem,calc(100vw-4rem))] md:-translate-x-1/2">
        <TableauJours
          lignes={jours.map((j) => ({
            jour: j,
            libelle: jourCourt.format(new Date(`${j}T00:00:00Z`)),
            aujourdhui: j === auj,
          }))}
          colonnes={colonnes}
          initiales={initiales}
        />
      </div>
      <p className="text-[13px] text-texte-2">
        Astuce : la touche « Entrée » passe au jour suivant. Sur ordinateur, tu
        peux aussi coller une colonne copiée depuis Excel. Les règles, les
        symptômes et les observations se notent jour par jour, dans ton journal.
      </p>
    </div>
  );
}
