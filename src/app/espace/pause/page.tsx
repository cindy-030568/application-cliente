import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { BoutonDeconnexion } from "@/components/hors-connexion";
import { Logo } from "@/components/ui";
import { lireFicheAbonnee } from "@/lib/abonnees-serveur";
import { exigerConnexion } from "@/lib/auth";
import { aujourdhuiParis, formaterDate } from "@/lib/bilan";
import { enPause } from "@/lib/fidelite";

export const metadata: Metadata = { title: "Mon espace en pause" };

/** Pendant la pause d'un mois : l'espace est fermé, tout est gardé, la reprise est automatique. */
export default async function PageEnPause() {
  const { supabase, profil } = await exigerConnexion();
  const { data: fiche } = await lireFicheAbonnee(supabase, profil.id);
  if (!fiche || fiche.formule !== "abonnement" || !enPause(fiche, aujourdhuiParis())) redirect("/espace");
  const jusquAu = fiche.abonnement_pause_jusqu_au && fiche.abonnement_pause_jusqu_au < "2999-01-01" ? fiche.abonnement_pause_jusqu_au : null;
  return (
    <main className="pt-encoche flex min-h-dvh items-center justify-center px-6 pb-10">
      <div className="flex w-full max-w-sm flex-col gap-6 apparition">
        <Logo className="text-2xl" />
        <h1 className="font-titre text-[30px] font-bold leading-tight">Ton espace est en pause 🌿</h1>
        <p className="text-texte-2">
          Prends ce temps pour toi, {profil.prenom || "toi"}. Tout est gardé : ton journal, tes favoris, ta liste de courses et tes bilans du mois.
        </p>
        <p className="rounded-carte bg-blanc-casse p-4 text-[15px] shadow-douce">
          {jusquAu
            ? `Ton abonnement reprend tout seul le ${formaterDate(jusquAu)} : tu retrouveras ton espace ce jour-là, sans rien faire.`
            : "Ton abonnement reprendra dès que la pause sera levée. Écris-moi si tu veux reprendre plus tôt."}
        </p>
        <p className="text-[14px] text-texte-2">Une question, ou envie de reprendre plus tôt ? Écris-moi, je te réponds avec plaisir.</p>
        <BoutonDeconnexion className="underline underline-offset-4">Me déconnecter</BoutonDeconnexion>
      </div>
    </main>
  );
}
