"use client";

import { useState, useTransition } from "react";
import { Bouton, CaseACocher, Message } from "@/components/ui";
import { importerSeancesDepart, type EtatExpress } from "./actions";

/** Ajouter les séances express préparées (data/seances-express-depart.json). */
export function ImportSeancesDepart({ nombre }: { nombre: number }) {
  const [etat, setEtat] = useState<EtatExpress>({});
  const [publier, setPublier] = useState(true);
  const [enCours, demarrer] = useTransition();
  return (
    <div className="flex flex-col gap-3">
      <CaseACocher
        name="publier_depart"
        label="Les publier tout de suite"
        aide="Sinon, elles arrivent en brouillon : tu les relis une par une avant de les publier."
        checked={publier}
        onChange={(e) => setPublier(e.currentTarget.checked)}
      />
      {etat.erreur && <Message ton="erreur">{etat.erreur}</Message>}
      {etat.succes && <Message ton="succes">{etat.succes}</Message>}
      {!etat.succes && (
        <Bouton className="self-start" disabled={enCours} onClick={() => demarrer(async () => setEtat(await importerSeancesDepart(publier)))}>
          {enCours ? "Ajout en cours…" : `Ajouter les ${nombre} nouvelles séances`}
        </Bouton>
      )}
    </div>
  );
}
