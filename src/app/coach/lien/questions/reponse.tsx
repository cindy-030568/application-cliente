"use client";

import { useActionState, useTransition, startTransition } from "react";
import { Bouton, Message, cx } from "@/components/ui";
import { STATUTS_QUESTION, type StatutQuestion } from "@/lib/lien-coach";
import { repondreQuestion, supprimerQuestion } from "../actions";

/** Répondre à une question : pour toutes (anonyme), en visio, ou en privé. */
export function ReponseQuestion({ id, reponse, statut }: { id: string; reponse: string | null; statut: StatutQuestion }) {
  const [etat, envoyer, enCours] = useActionState(repondreQuestion.bind(null, id), {});
  const [suppression, demarrer] = useTransition();
  const choix: { valeur: Exclude<StatutQuestion, "en_attente">; aide: string }[] = [
    { valeur: "publiee", aide: "visible par toutes, sans dire qui a posé la question" },
    { valeur: "visio", aide: "tu y réponds pendant la visio du mois" },
    { valeur: "privee", aide: "elle seule voit ta réponse" },
  ];
  return (
    <form
      // Envoi « à la main » : en cas d'erreur, ce qui a été tapé reste dans le formulaire.
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startTransition(() => envoyer(fd));
      }}
      className="flex flex-col gap-3"
    >
      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-medium">Ma réponse</span>
        <textarea name="reponse" rows={4} maxLength={5000} defaultValue={reponse ?? ""} className="rounded-xl border border-ligne bg-white px-3 py-2 text-[15px]" />
      </label>
      <fieldset className="flex flex-wrap gap-2">
        <legend className="sr-only">Comment je réponds</legend>
        {choix.map((c) => (
          <label key={c.valeur} className="cursor-pointer" title={c.aide}>
            <input type="radio" name="statut" value={c.valeur} defaultChecked={statut === c.valeur || (statut === "en_attente" && c.valeur === "publiee")} className="peer sr-only" />
            <span className={cx("inline-flex rounded-full bg-creme px-3.5 py-1.5 text-[13.5px] peer-checked:bg-chocolat peer-checked:text-creme peer-focus-visible:ring-2 peer-focus-visible:ring-accent")}>
              {STATUTS_QUESTION[c.valeur]}
            </span>
          </label>
        ))}
      </fieldset>
      {etat.erreur && <Message ton="erreur">{etat.erreur}</Message>}
      {etat.succes && <Message ton="succes">{etat.succes}</Message>}
      <div className="flex flex-wrap gap-3">
        <Bouton type="submit" disabled={enCours}>
          {enCours ? "Envoi…" : statut === "en_attente" ? "Répondre" : "Mettre à jour"}
        </Bouton>
        <Bouton
          type="button"
          variante="discret"
          disabled={suppression}
          onClick={() => {
            if (window.confirm("Supprimer cette question ?")) demarrer(async () => void (await supprimerQuestion(id)));
          }}
        >
          Supprimer
        </Bouton>
      </div>
    </form>
  );
}
