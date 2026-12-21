"use client";

import { useState, useTransition } from "react";
import { Bouton, CaseACocher, Message } from "@/components/ui";
import { importerDefisDepart, type EtatDefi } from "./actions";

/** Ajouter les défis préparés (data/defis-depart.json). */
export function ImportDefisDepart({ nombre }: { nombre: number }) {
  const [etat, setEtat] = useState<EtatDefi>({});
  const [publier, setPublier] = useState(true);
  const [enCours, demarrer] = useTransition();
  return (
    <div className="flex flex-col gap-3">
      <CaseACocher
        name="publier_defis_depart"
        label="Les publier tout de suite"
        aide="Chaque défi n’apparaît chez tes clientes que 2 semaines avant son début. Sinon, ils arrivent en brouillon : tu les relis avant de les publier."
        checked={publier}
        onChange={(e) => setPublier(e.currentTarget.checked)}
      />
      {etat.erreur && <Message ton="erreur">{etat.erreur}</Message>}
      {etat.succes && <Message ton="succes">{etat.succes}</Message>}
      {!etat.succes && (
        <Bouton className="self-start" disabled={enCours} onClick={() => demarrer(async () => setEtat(await importerDefisDepart(publier)))}>
          {enCours ? "Ajout en cours…" : `Ajouter les ${nombre} défis`}
        </Bouton>
      )}
    </div>
  );
}
