"use client";

import { useState, useTransition } from "react";
import { Bouton, Message } from "@/components/ui";
import { couperConnexion } from "./actions";

const date = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" });

export type Connexion = { id: string; nom: string; cree_le: string; dernier_usage: string | null };

/** Les connexions actives de Claude, et le bouton pour les couper. */
export function Connexions({ connexions }: { connexions: Connexion[] }) {
  const [etat, setEtat] = useState<{ erreur?: string; succes?: string }>({});
  const [enCours, demarrer] = useTransition();
  const couper = (id: string | null) => {
    if (!window.confirm(id ? "Couper cette connexion ? Claude n’aura plus accès." : "Couper toutes les connexions ? Claude n’aura plus accès.")) return;
    demarrer(async () => setEtat(await couperConnexion(id)));
  };
  return (
    <div className="flex flex-col gap-3">
      {connexions.length === 0 ? (
        <p className="text-[14.5px] text-texte-2">Aucune connexion active : Claude n’a pas accès à l’appli.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-ligne">
          {connexions.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <span className="flex flex-col">
                <span className="font-medium">{c.nom}</span>
                <span className="text-[13px] text-texte-2">
                  Autorisé le {date.format(new Date(c.cree_le))}
                  {c.dernier_usage ? ` · dernière lecture le ${date.format(new Date(c.dernier_usage))}` : ""}
                </span>
              </span>
              <Bouton type="button" variante="contour" disabled={enCours} onClick={() => couper(c.id)}>
                Couper
              </Bouton>
            </li>
          ))}
        </ul>
      )}
      {connexions.length > 1 && (
        <Bouton type="button" variante="discret" disabled={enCours} onClick={() => couper(null)}>
          Tout couper
        </Bouton>
      )}
      {etat.erreur && <Message ton="erreur">{etat.erreur}</Message>}
      {etat.succes && <Message ton="succes">{etat.succes}</Message>}
    </div>
  );
}
