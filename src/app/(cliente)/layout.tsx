import { exigerCliente } from "@/lib/auth";
import { aujourdhuiParis, visiteANoter } from "@/lib/bilan";
import { encouragementDuJour } from "@/lib/encouragements";
import { EncouragementDuJour } from "@/components/encouragement";
import { BandeauHorsConnexion } from "@/components/hors-connexion";
import { accesCommunaute } from "@/lib/communaute-serveur";
import { lireSuiviSport } from "@/lib/paiements-serveur";
import { EnregistrementServiceWorker } from "@/components/pwa";
import { BarreOnglets } from "./barre-onglets";
import { AlerteNavigateur } from "@/components/alerte-navigateur";

export default async function LayoutCliente({ children }: { children: React.ReactNode }) {
  const { supabase, profil, fiche } = await exigerCliente();
  // Note la visite (au plus une fois par heure) pour les alertes de décrochage côté coach.
  if (visiteANoter(fiche.derniere_visite)) await supabase.rpc("noter_visite");
  const [communaute, sport] = await Promise.all([accesCommunaute(supabase, profil.id), lireSuiviSport(supabase, profil.id)]);
  const jour = aujourdhuiParis();
  return (
    <>
      <AlerteNavigateur />
      <div className="pb-onglets mx-auto min-h-dvh w-full max-w-lg">
        <div className="px-5">
          <BandeauHorsConnexion />
        </div>
        {children}
      </div>
      <BarreOnglets communaute={communaute ? { nonLus: communaute.nonLus } : null} sport={sport} />
      <EnregistrementServiceWorker />
      <EncouragementDuJour jour={jour} phrase={encouragementDuJour(jour)} />
    </>
  );
}
