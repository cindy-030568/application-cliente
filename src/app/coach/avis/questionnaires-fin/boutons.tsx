"use client";

import { useState, useTransition } from "react";
import { Bouton, Message } from "@/components/ui";
import { marquerQuestionnaireFinLu, type EtatLu } from "./actions";

/** « Marquer comme lu » sous un questionnaire de fin. */
export function BoutonQuestionnaireLu({ clienteId }: { clienteId: string }) {
  const [etat, setEtat] = useState<EtatLu>({});
  const [enCours, demarrer] = useTransition();
  if (etat.succes) return <span className="text-[13.5px] text-succes">Lu ✓</span>;
  return (
    <>
      <Bouton variante="contour" className="min-h-10 w-fit" disabled={enCours} onClick={() => demarrer(async () => setEtat(await marquerQuestionnaireFinLu(clienteId)))}>
        Marquer comme lu
      </Bouton>
      {etat.erreur && <Message ton="erreur">{etat.erreur}</Message>}
    </>
  );
}

/** Les réponses d'un questionnaire (questionnaire de fin). */
export function ListeReponses({ reponses }: { reponses: { question: string; reponse: string | string[] }[] }) {
  return (
    <dl className="flex flex-col gap-3 text-[14.5px]">
      {reponses.map((r, i) => (
        <div key={i}>
          <dt className="text-[13.5px] text-texte-2">{r.question}</dt>
          <dd className="whitespace-pre-line">{Array.isArray(r.reponse) ? r.reponse.join(" · ") : r.reponse}</dd>
        </div>
      ))}
    </dl>
  );
}
