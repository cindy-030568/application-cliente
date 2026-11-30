"use client";

import { useActionState, useState, useTransition, startTransition } from "react";
import { BoutonEnvoi } from "@/components/bouton-envoi";
import { Message, cx } from "@/components/ui";
import { basculerActionTheme, poserQuestion, retirerQuestion } from "@/app/avec-cindy-actions";

/** Les actions du thème du mois, à cocher (privé). */
export function ActionsTheme({ themeId, actions, faites, semaine }: { themeId: string; actions: string[]; faites: number[]; semaine: number | null }) {
  const [cochees, setCochees] = useState(() => new Set(faites));
  const [erreur, setErreur] = useState<string>();
  const [, demarrer] = useTransition();
  const basculer = (i: number) => {
    const fait = !cochees.has(i);
    setCochees((c) => {
      const n = new Set(c);
      if (fait) n.add(i);
      else n.delete(i);
      return n;
    });
    demarrer(async () => {
      const r = await basculerActionTheme(themeId, i, fait);
      if (r.erreur) {
        setErreur(r.erreur);
        setCochees((c) => {
          const n = new Set(c);
          if (fait) n.delete(i);
          else n.add(i);
          return n;
        });
      }
    });
  };
  return (
    <div className="flex flex-col gap-2">
      <ol className="flex flex-col gap-2">
        {actions.map((a, i) => (
          <li key={i}>
            <label className={cx("flex cursor-pointer items-start gap-3 rounded-xl p-3", i === semaine ? "bg-accent-pale" : "bg-creme/70")}>
              <input type="checkbox" checked={cochees.has(i)} onChange={() => basculer(i)} className="mt-0.5 size-5 shrink-0 accent-[var(--accent)]" />
              <span className="flex flex-col">
                <span className="text-[12px] font-medium uppercase tracking-[0.12em] text-caramel-texte">
                  Semaine {i + 1}
                  {i === semaine ? " · cette semaine" : ""}
                </span>
                <span className={cochees.has(i) ? "text-[15px] text-texte-2 line-through" : "text-[15px]"}>{a}</span>
              </span>
            </label>
          </li>
        ))}
      </ol>
      {erreur && <Message ton="erreur">{erreur}</Message>}
    </div>
  );
}

/** « Ma question à Cindy » : le formulaire (une question par mois). */
export function FormulaireQuestion() {
  const [etat, envoyer] = useActionState(poserQuestion, {});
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
        <span className="text-[14.5px] font-medium">Ta question du mois</span>
        <textarea
          name="question"
          rows={3}
          maxLength={1000}
          required
          placeholder="Alimentation, sport, organisation, motivation… Je réponds à toutes."
          className="rounded-xl border border-ligne bg-white px-4 py-3 text-[16px]"
        />
      </label>
      <p className="text-[13px] text-texte-2">Ta question est anonyme : personne ne saura que c’est toi. Ma réponse sera visible par toutes, ici.</p>
      {etat.erreur && <Message ton="erreur">{etat.erreur}</Message>}
      {etat.succes && <Message ton="succes">{etat.succes}</Message>}
      <BoutonEnvoi>Envoyer ma question</BoutonEnvoi>
    </form>
  );
}

export function RetirerQuestion({ id }: { id: string }) {
  const [enCours, demarrer] = useTransition();
  return (
    <button
      type="button"
      disabled={enCours}
      onClick={() => {
        if (window.confirm("Retirer ta question ? Tu pourras en poser une autre ce mois-ci.")) demarrer(async () => void (await retirerQuestion(id)));
      }}
      className="self-start text-[13.5px] text-texte-2 underline underline-offset-4"
    >
      Retirer ma question
    </button>
  );
}
