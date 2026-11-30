import type { Metadata } from "next";
import { EnTete } from "@/app/(cliente)/composants";
import { AvecCindy } from "@/components/lien/avec-cindy";
import { exigerAbonnee } from "@/lib/auth";
import { aujourdhuiParis } from "@/lib/bilan";

export const metadata: Metadata = { title: "Avec Cindy" };

export default async function AvecCindyAbonnee() {
  const { supabase, profil } = await exigerAbonnee();
  return (
    <>
      <EnTete titre="Avec Cindy" sousTitre="Le thème du mois, la visio et tes questions 💛" profil="/espace/profil" />
      <div className="px-5 pb-8 pt-3">
        <AvecCindy supabase={supabase} moi={profil.id} aujourdhui={aujourdhuiParis()} espace="abonnee" />
      </div>
    </>
  );
}
