import type { Metadata } from "next";
import Link from "next/link";
import { IconeRetour } from "@/components/icones";
import { Carte } from "@/components/ui";
import { textePrix } from "@/lib/abonnement";
import { lireReglagesAbonnement } from "@/lib/abonnees-serveur";
import { exigerAbonnee } from "@/lib/auth";
import { aujourdhuiParis, formaterDate } from "@/lib/bilan";
import { economieAnnuelle, euros, pausePossible, texteMoisOfferts } from "@/lib/fidelite";
import { lirePrix } from "@/lib/stripe";
import { createAdminClient } from "@/lib/supabase/admin";
import { BoutonAbonnement } from "../../../boutons-abonnement";
import { ChoixArret } from "./choix";

export const metadata: Metadata = { title: "Arrêter mon abonnement" };

/**
 * Arrêter son abonnement, en 3 clics : profil → « Arrêter mon abonnement » → « Confirmer l'arrêt ».
 * Avant, une seule proposition sur le même écran : la pause d'un mois, ou le passage à l'année.
 */
export default async function PageArreter() {
  const { profil, fiche } = await exigerAbonnee();
  const fin = fiche.abonnement_fin_periode ? formaterDate(fiche.abonnement_fin_periode) : null;
  // Déjà arrêté : la confirmation, et la possibilité de revenir sur sa décision.
  if (fiche.abonnement_resilie) {
    return (
      <div className="pt-encoche flex flex-col gap-5 px-5 pb-6">
        <Link href="/espace/profil" className="inline-flex items-center gap-1 text-[15px] text-texte-2">
          <IconeRetour className="size-5" /> Mon profil
        </Link>
        <h1 className="font-titre text-[30px] font-bold leading-tight">Ton abonnement est arrêté</h1>
        <Carte className="flex flex-col gap-3">
          <p className="text-[15px]">
            Ton abonnement est arrêté. Tu ne seras plus prélevée, et tu gardes ton accès {fin ? `jusqu’au ${fin}` : "jusqu’à la fin de la période payée"}. Tes données sont
            gardées 6 mois si tu reviens. Merci pour ces moments ensemble 💛
          </p>
          <BoutonAbonnement action="rester" />
        </Carte>
      </div>
    );
  }
  const auj = aujourdhuiParis();
  const mensuel = fiche.abonnement_formule === "mensuel";
  const reglages = mensuel ? await lireReglagesAbonnement(createAdminClient()).catch(() => null) : null;
  const [prixMensuel, prixAnnuel] = await Promise.all([lirePrix(reglages?.prixMensuel ?? null), lirePrix(reglages?.prixAnnuel ?? null)]);
  const eco = economieAnnuelle(prixMensuel?.unit_amount ?? null, prixAnnuel?.unit_amount ?? null);
  const possible = mensuel && fiche.abonnement_pause_jusqu_au !== undefined ? pausePossible(fiche, auj) : null;
  const pause = !possible ? null : possible.ok ? { des: formaterDate(possible.des), jusquAu: formaterDate(possible.jusquAu) } : { raison: possible.raison };
  const annuel =
    mensuel && prixAnnuel?.active && textePrix(prixAnnuel)
      ? {
          prix: `${textePrix(prixAnnuel)}${prixMensuel ? ` au lieu de ${euros((prixMensuel.unit_amount ?? 0) * 12)} sur 12 mois` : ""}`,
          economie: eco ? `tu économises ${euros(eco.centimes)}, soit ${texteMoisOfferts(eco.mois)}` : null,
        }
      : null;
  return (
    <div className="pt-encoche flex flex-col gap-5 px-5 pb-6">
      <Link href="/espace/profil" className="inline-flex items-center gap-1 text-[15px] text-texte-2">
        <IconeRetour className="size-5" /> Mon profil
      </Link>
      <div className="flex flex-col gap-1">
        <h1 className="font-titre text-[30px] font-bold leading-tight">Avant de partir…</h1>
        <p className="text-[15px] text-texte-2">
          {profil.prenom ? `${profil.prenom}, merci` : "Merci"} pour ce bout de chemin ensemble 💛 Tu peux arrêter tout de suite en bas de la page. Mais si c’est une question de temps
          ou de budget, j’ai peut-être une solution pour toi.
        </p>
      </div>
      <ChoixArret pause={pause} annuel={annuel} finPeriode={fin} />
    </div>
  );
}
