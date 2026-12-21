import type { Metadata } from "next";
import { FetesTerminees, ModuleFetes } from "@/components/fetes/module-fetes";
import { exigerAbonnee } from "@/lib/auth";
import { aujourdhuiParis } from "@/lib/bilan";
import { choisirRecettesFetes, choisirSeancesFetes, saisonAffichee } from "@/lib/fetes";
import { urlPhotoRecette } from "@/lib/recettes";
import { lireSeancesExpress } from "@/lib/seances-express-serveur";
import { EnTete } from "../../../(cliente)/composants";

export const metadata: Metadata = { title: "Spécial fêtes" };

/** « Spécial fêtes » (abonnées), du 20 décembre au 2 janvier. */
export default async function PageFetesAbonnee() {
  const { supabase } = await exigerAbonnee();
  const saison = saisonAffichee(aujourdhuiParis());
  const entete = <EnTete titre="Spécial fêtes 🎄" sousTitre="Profiter, partager, savourer : sans culpabilité 💛" profil="/espace/profil" />;
  if (saison === null)
    return (
      <>
        {entete}
        <FetesTerminees />
      </>
    );
  const [{ data: recettes }, seances] = await Promise.all([
    supabase.from("recettes").select("id, titre, photo_path").eq("publiee", true).returns<{ id: string; titre: string; photo_path: string | null }[]>(),
    lireSeancesExpress(supabase, { publiees: true }),
  ]);
  const dispo = (recettes ?? []).map((r) => ({ id: r.id, titre: r.titre, href: `/espace/recettes/${r.id}`, photo: urlPhotoRecette(r.photo_path) }));
  return (
    <>
      {entete}
      <ModuleFetes
        saison={saison}
        recettes={choisirRecettesFetes(dispo)}
        lienRecettes="/espace/recettes"
        seances={choisirSeancesFetes(seances ?? []).map((s) => ({ id: s.id, titre: s.titre, duree: s.duree_minutes }))}
        lienSeances="/espace/bouger"
      />
    </>
  );
}
