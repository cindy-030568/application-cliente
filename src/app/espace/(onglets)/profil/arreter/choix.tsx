"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Bouton, Carte, Message, ZoneTexte, classesBouton } from "@/components/ui";
import { RAISONS_ARRET, type RaisonArret } from "@/lib/fidelite";
import { arreterAbonnement, mettreEnPause, passerAnnuel, type EtatChoix } from "../../../abonnement-actions";

type Props = {
  /** Pause possible : dates déjà formatées ; sinon la raison (affichée en petit) */
  pause: { des: string; jusquAu: string } | { raison: string } | null;
  /** Passage à l'année possible : textes déjà formatés */
  annuel: { prix: string; economie: string | null } | null;
  finPeriode: string | null;
};

/** L'écran « Arrêter mon abonnement » : raison facultative, pause, passage à l'année, ou confirmation de l'arrêt. */
export function ChoixArret({ pause, annuel, finPeriode }: Props) {
  const [raison, setRaison] = useState<RaisonArret | "">("");
  const [commentaire, setCommentaire] = useState("");
  const [confirmerAnnuel, setConfirmerAnnuel] = useState(false);
  const [etat, setEtat] = useState<EtatChoix>({});
  const [enCours, demarrer] = useTransition();
  const [quoi, setQuoi] = useState<string>();

  const lancer = (nom: string, action: (e: EtatChoix, f: FormData) => Promise<EtatChoix>) => {
    const f = new FormData();
    if (raison) f.set("raison", raison);
    if (commentaire.trim()) f.set("commentaire", commentaire);
    setQuoi(nom);
    demarrer(async () => setEtat(await action({}, f)));
  };

  if (etat.fait) {
    return (
      <Carte className="flex flex-col gap-4">
        <Message ton="succes">{etat.succes}</Message>
        <Link href="/espace/profil" className={classesBouton("contour", true)}>
          Retour à mon profil
        </Link>
      </Carte>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <Carte className="flex flex-col gap-3">
        <h2 className="font-titre text-xl font-bold">Qu’est-ce qui te fait partir ?</h2>
        <p className="text-[14px] text-texte-2">Facultatif, mais ça m’aide vraiment à améliorer l’appli.</p>
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Raison de l’arrêt">
          {(Object.keys(RAISONS_ARRET) as RaisonArret[]).map((r) => (
            <button
              key={r}
              type="button"
              role="radio"
              aria-checked={raison === r}
              onClick={() => setRaison(raison === r ? "" : r)}
              className={`rounded-full border px-3.5 py-2 text-left text-[14px] ${raison === r ? "border-chocolat bg-chocolat text-creme" : "border-ligne bg-white text-chocolat"}`}
            >
              {RAISONS_ARRET[r]}
            </button>
          ))}
        </div>
        <ZoneTexte label="Un mot pour moi (facultatif)" name="commentaire" maxLength={500} value={commentaire} onChange={(e) => setCommentaire(e.target.value)} />
      </Carte>

      {pause && "des" in pause && (
        <Carte className="flex flex-col gap-3 bg-accent-pale/50">
          <h2 className="font-titre text-xl font-bold">Et si tu faisais plutôt une pause ? 🌿</h2>
          <p className="text-[14.5px]">
            Tu gardes ton accès jusqu’au {pause.des}, puis ton espace se met en pause jusqu’au {pause.jusquAu}. Tu ne paies rien pendant un mois, tout est gardé, et ton abonnement
            reprend tout seul.
          </p>
          <Bouton disabled={enCours} onClick={() => lancer("pause", mettreEnPause)}>
            {enCours && quoi === "pause" ? "Un instant…" : "Faire une pause d’un mois"}
          </Bouton>
        </Carte>
      )}

      {annuel && (
        <Carte className="flex flex-col gap-3">
          <h2 className="font-titre text-xl font-bold">Ou passer à l’année</h2>
          <p className="text-[14.5px]">
            {annuel.prix}
            {annuel.economie ? ` : ${annuel.economie}.` : "."}
          </p>
          {confirmerAnnuel ? (
            <>
              <p className="text-[14px] text-texte-2">Tu paies l’année aujourd’hui, moins ce qui reste de ton mois en cours. Ensuite, plus rien pendant 12 mois.</p>
              <div className="flex flex-wrap gap-2">
                <Bouton variante="sombre" disabled={enCours} onClick={() => lancer("annuel", passerAnnuel)}>
                  {enCours && quoi === "annuel" ? "Un instant…" : "Oui, je passe à l’année"}
                </Bouton>
                <Bouton variante="discret" disabled={enCours} onClick={() => setConfirmerAnnuel(false)}>
                  Annuler
                </Bouton>
              </div>
            </>
          ) : (
            <Bouton variante="contour" disabled={enCours} onClick={() => setConfirmerAnnuel(true)}>
              Passer à l’année
            </Bouton>
          )}
        </Carte>
      )}

      {etat.erreur && <Message ton="erreur">{etat.erreur}</Message>}

      <Carte className="flex flex-col gap-3">
        <h2 className="font-titre text-xl font-bold">Arrêter mon abonnement</h2>
        <p className="text-[14.5px]">
          Tu ne seras plus prélevée. Tu gardes ton accès {finPeriode ? `jusqu’au ${finPeriode}` : "jusqu’à la fin de la période payée"}, et tes données sont gardées 6 mois si tu
          reviens.
        </p>
        <Bouton variante="danger" disabled={enCours} onClick={() => lancer("arret", arreterAbonnement)}>
          {enCours && quoi === "arret" ? "Un instant…" : "Confirmer l’arrêt"}
        </Bouton>
        {pause && "raison" in pause && <p className="text-[13px] text-texte-2">{pause.raison}</p>}
      </Carte>
    </div>
  );
}
