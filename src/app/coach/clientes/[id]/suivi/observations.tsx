"use client";

import { useState, useTransition } from "react";
import { repondreObservation } from "./observations-actions";

/** Petit « Répondre » sous une observation, dans le tableau de son journal. */
export function ReponseObservation({
  clienteId,
  jour,
  reponse,
  vueLe,
}: {
  clienteId: string;
  jour: string;
  reponse: string | null;
  vueLe: string | null;
}) {
  const [actuelle, setActuelle] = useState(reponse);
  const [ouvert, setOuvert] = useState(false);
  const [brouillon, setBrouillon] = useState(reponse ?? "");
  const [erreur, setErreur] = useState<string>();
  const [enCours, demarrer] = useTransition();
  const envoyer = (texte: string) =>
    demarrer(async () => {
      const r = await repondreObservation(clienteId, jour, texte);
      setErreur(r.erreur);
      if (!r.erreur) {
        setActuelle(r.reponse ?? null);
        setBrouillon(r.reponse ?? "");
        setOuvert(false);
      }
    });

  if (ouvert) {
    return (
      <span className="mt-1 flex min-w-56 flex-col gap-1">
        <textarea
          value={brouillon}
          onChange={(e) => setBrouillon(e.target.value)}
          maxLength={2000}
          rows={2}
          autoFocus
          aria-label="Ta réponse"
          placeholder="Ta réponse…"
          className="rounded-lg border border-ligne bg-white px-2 py-1 text-[13px] text-chocolat focus:border-chocolat focus:outline-none"
        />
        <span className="flex gap-3 text-[12.5px]">
          <button type="button" className="font-medium text-chocolat underline underline-offset-2" disabled={enCours || !brouillon.trim()} onClick={() => envoyer(brouillon)}>
            {enCours ? "Envoi…" : "Envoyer"}
          </button>
          {actuelle && (
            <button type="button" className="underline underline-offset-2" disabled={enCours} onClick={() => envoyer("")}>
              Retirer
            </button>
          )}
          <button type="button" className="underline underline-offset-2" disabled={enCours} onClick={() => { setOuvert(false); setBrouillon(actuelle ?? ""); setErreur(undefined); }}>
            Annuler
          </button>
        </span>
        {erreur && <span className="text-[12.5px] text-erreur">{erreur}</span>}
      </span>
    );
  }
  if (!actuelle) {
    return (
      <button type="button" className="mt-0.5 block text-[12.5px] text-chocolat underline underline-offset-2" onClick={() => setOuvert(true)}>
        💌 Répondre
      </button>
    );
  }
  return (
    <button
      type="button"
      title="Modifier ma réponse"
      className="mt-1 block rounded-lg bg-accent-pale/60 px-2 py-1 text-left text-chocolat"
      onClick={() => setOuvert(true)}
    >
      💌 {actuelle}
      <span className="ml-1 text-[11.5px] text-texte-2">{actuelle === reponse && vueLe ? "· lue ✓" : "· envoyée"}</span>
    </button>
  );
}
