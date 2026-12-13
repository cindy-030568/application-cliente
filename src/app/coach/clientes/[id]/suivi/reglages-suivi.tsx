"use client";

import { useActionState } from "react";
import { BoutonEnvoi } from "@/components/bouton-envoi";
import { CaseACocher, Message } from "@/components/ui";
import { reglerSuivi } from "../../suivi-actions";

export function ReglagesSuivi({
  clienteId,
  sansChiffres,
  masquerPoids,
}: {
  clienteId: string;
  sansChiffres: boolean;
  masquerPoids: boolean;
}) {
  const [etat, envoyer] = useActionState(reglerSuivi.bind(null, clienteId), {});
  return (
    <form action={envoyer} className="flex flex-col gap-4">
      <CaseACocher
        name="mode_sans_chiffres"
        label="Mode sans chiffres"
        aide="Ni poids, ni mensurations, ni photos : seulement ses ressentis."
        defaultChecked={sansChiffres}
      />
      <CaseACocher
        name="masquer_graph_poids"
        label="Masquer le graphique du poids"
        aide="Les autres graphiques restent visibles."
        defaultChecked={masquerPoids}
      />
      {etat.erreur && <Message ton="erreur">{etat.erreur}</Message>}
      {etat.succes && <Message ton="succes">{etat.succes}</Message>}
      <div>
        <BoutonEnvoi variante="sombre">Enregistrer</BoutonEnvoi>
      </div>
    </form>
  );
}
