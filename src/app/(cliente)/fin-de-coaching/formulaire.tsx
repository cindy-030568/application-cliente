"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Bouton, Message } from "@/components/ui";
import { parSection, type QuestionArrivee } from "@/lib/questionnaire";
import { Question } from "@/app/questionnaire/formulaire";
import { envoyerQuestionnaireFin, type EtatQuestionnaireFin } from "./actions";

/** Questionnaire de fin : mêmes champs que le questionnaire d'arrivée, rien d'obligatoire par défaut. */
export function FormulaireQuestionnaireFin({ questions }: { questions: QuestionArrivee[] }) {
  const [etat, setEtat] = useState<EtatQuestionnaireFin>({});
  const [enCours, demarrer] = useTransition();
  const router = useRouter();
  return (
    <form
      className="flex flex-col gap-7"
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        demarrer(async () => {
          const r = await envoyerQuestionnaireFin(fd);
          setEtat(r);
          if (r.envoye) {
            router.refresh();
            window.scrollTo({ top: 0, behavior: "smooth" });
          } else window.scrollTo({ top: 0, behavior: "smooth" });
        });
      }}
    >
      {etat.erreur && (
        <Message ton="erreur">
          {etat.erreur}
          {etat.manquantes?.length ? ` (${etat.manquantes.join(" · ")})` : ""}
        </Message>
      )}
      {parSection(questions).map(({ section, questions: liste }) => (
        <fieldset key={section} className="flex flex-col gap-5 rounded-bloc bg-blanc-casse p-5 shadow-douce">
          {section && <legend className="mb-1 font-titre text-[20px] font-bold">{section}</legend>}
          {liste.map((q) => (
            <Question key={q.id} q={q} categories={[]} manquante={Boolean(etat.manquantes?.includes(q.libelle))} />
          ))}
        </fieldset>
      ))}
      <Bouton type="submit" pleineLargeur className="min-h-14 text-[16.5px]" disabled={enCours}>
        {enCours ? "Envoi…" : "Envoyer mes réponses 💛"}
      </Bouton>
    </form>
  );
}
