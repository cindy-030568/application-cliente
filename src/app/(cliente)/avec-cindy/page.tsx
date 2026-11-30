import type { Metadata } from "next";
import Link from "next/link";
import { IconeRetour } from "@/components/icones";
import { AvecCindy } from "@/components/lien/avec-cindy";
import { exigerCliente } from "@/lib/auth";
import { aujourdhuiParis } from "@/lib/bilan";

export const metadata: Metadata = { title: "Avec Cindy" };

export default async function AvecCindyCoachee() {
  const { supabase, profil } = await exigerCliente();
  return (
    <div className="pt-encoche flex flex-col gap-5 px-5 pb-8">
      <Link href="/" className="inline-flex min-h-11 items-center gap-1 self-start text-[14.5px] text-texte-2">
        <IconeRetour className="size-5" /> Accueil
      </Link>
      <div className="flex flex-col gap-1">
        <h1 className="font-titre text-[30px] font-bold leading-[1.12]">Avec Cindy</h1>
        <p className="font-main text-[22px] leading-tight text-caramel-texte">Le thème du mois, la visio et tes questions 💛</p>
      </div>
      <AvecCindy supabase={supabase} moi={profil.id} aujourdhui={aujourdhuiParis()} espace="coaching" />
    </div>
  );
}
