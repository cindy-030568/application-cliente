"use client";

import { useState, useTransition } from "react";
import { Bouton, Message } from "@/components/ui";
import { annulerMaPause, resterAbonnee, type EtatChoix } from "./abonnement-actions";

/** « Annuler ma pause » (avant qu'elle commence) ou « Je reste finalement » (après un arrêt). */
export function BoutonAbonnement({ action }: { action: "annuler_pause" | "rester" }) {
  const [etat, setEtat] = useState<EtatChoix>({});
  const [enCours, demarrer] = useTransition();
  if (etat.succes) return <Message ton="succes">{etat.succes}</Message>;
  return (
    <div className="flex flex-col gap-2">
      <Bouton
        variante={action === "rester" ? "principal" : "contour"}
        disabled={enCours}
        onClick={() => demarrer(async () => setEtat(await (action === "rester" ? resterAbonnee() : annulerMaPause())))}
      >
        {enCours ? "Un instant…" : action === "rester" ? "Je reste finalement" : "Annuler ma pause"}
      </Bouton>
      {etat.erreur && <Message ton="erreur">{etat.erreur}</Message>}
    </div>
  );
}
