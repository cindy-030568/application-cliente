import type { Metadata } from "next";
import { FetesTerminees, ModuleFetes } from "@/components/fetes/module-fetes";
import { exigerCliente } from "@/lib/auth";
import { aujourdhuiParis } from "@/lib/bilan";
import { choisirRecettesFetes, choisirSeancesFetes, saisonAffichee } from "@/lib/fetes";
import { urlPhotoRecette } from "@/lib/recettes";
import { recettesAdapteesCliente, recettesInspiration } from "@/lib/recettes-adaptees";
import { accesExpress } from "@/lib/seances-express";
import { lireSeancesExpress } from "@/lib/seances-express-serveur";
import { EnTete } from "../composants";

export const metadata: Metadata = { title: "Spécial fêtes" };

/** « Spécial fêtes » (clientes coachées), du 20 décembre au 2 janvier. */
export default async function PageFetesCliente() {
  const { supabase, profil, fiche, reglages } = await exigerCliente();
  const saison = saisonAffichee(aujourdhuiParis());
  const entete = <EnTete titre="Spécial fêtes 🎄" sousTitre="Profiter, partager, savourer : sans culpabilité 💛" />;
  if (saison === null)
    return (
      <>
        {entete}
        <FetesTerminees />
      </>
    );
  const express = accesExpress(fiche);
  const [repas, seances] = await Promise.all([
    recettesAdapteesCliente(supabase, profil.id, reglages).catch(() => []),
    express ? lireSeancesExpress(supabase, { publiees: true }) : Promise.resolve(null),
  ]);
  // Seulement les recettes adaptées à ses repas : ce sont celles qu'elle peut ouvrir.
  const dispo = recettesInspiration(repas).map((x) => ({
    id: x.recette.id,
    titre: x.recette.titre,
    href: `/recettes/${x.recette.id}?repas=${x.repas[0]}`,
    photo: urlPhotoRecette(x.recette.photo_path),
  }));
  return (
    <>
      {entete}
      <ModuleFetes
        saison={saison}
        recettes={choisirRecettesFetes(dispo)}
        lienRecettes="/recettes"
        seances={choisirSeancesFetes(seances ?? []).map((s) => ({ id: s.id, titre: s.titre, duree: s.duree_minutes }))}
        lienSeances={express ? "/seances-express" : null}
      />
    </>
  );
}
