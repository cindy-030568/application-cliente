"use client";

import { useEffect, useState, useTransition } from "react";
import { Bouton, Message } from "@/components/ui";
import { choisirObjectif, marquerBilanVu, type EtatObjectif } from "../../bilan-mois-actions";

/** Choisir (ou écrire) son objectif du mois suivant. */
export function ChoixObjectif({ mois, moisSuivant, actuel, idees, nouveau }: { mois: string; moisSuivant: string; actuel: string | null; idees: string[]; nouveau: boolean }) {
  const [texte, setTexte] = useState(actuel ?? "");
  const [modifier, setModifier] = useState(!actuel);
  const [etat, setEtat] = useState<EtatObjectif>({});
  const [enCours, demarrer] = useTransition();

  useEffect(() => {
    if (nouveau) void marquerBilanVu(mois);
  }, [mois, nouveau]);

  const objectif = etat.objectif ?? actuel;
  if (!modifier && objectif) {
    return (
      <div className="flex flex-col gap-2">
        <p className="rounded-xl bg-accent-pale/60 px-4 py-3 font-medium">🎯 {objectif}</p>
        {etat.succes && <Message ton="succes">{etat.succes}</Message>}
        <Bouton variante="discret" className="w-fit" onClick={() => setModifier(true)}>
          Changer mon objectif
        </Bouton>
      </div>
    );
  }
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        demarrer(async () => {
          const r = await choisirObjectif(mois, texte);
          setEtat(r);
          if (r.objectif) setModifier(false);
        });
      }}
    >
      <div className="flex flex-col gap-2" role="radiogroup" aria-label="Idées d’objectif">
        {idees.map((i) => (
          <button
            key={i}
            type="button"
            role="radio"
            aria-checked={texte === i}
            onClick={() => setTexte(i)}
            className={`rounded-xl border px-4 py-3 text-left text-[14.5px] ${texte === i ? "border-chocolat bg-chocolat text-creme" : "border-ligne bg-white"}`}
          >
            {i}
          </button>
        ))}
      </div>
      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-medium">Ou écris le tien</span>
        <input
          value={texte}
          onChange={(e) => setTexte(e.target.value)}
          maxLength={160}
          placeholder={`Mon objectif de ${moisSuivant}`}
          className="min-h-12 rounded-xl border border-ligne bg-white px-4 text-[16px] focus:border-chocolat focus:outline-none focus:ring-2 focus:ring-accent-pale"
        />
      </label>
      {etat.erreur && <Message ton="erreur">{etat.erreur}</Message>}
      <Bouton type="submit" disabled={enCours}>
        {enCours ? "Un instant…" : "C’est mon objectif"}
      </Bouton>
    </form>
  );
}
