"use client";

import { useState, useTransition } from "react";
import { Bouton, Message } from "@/components/ui";
import { repondreObservation, type EtatReponseObservation } from "./observations-actions";

const quand = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", timeZone: "Europe/Paris" });

/** Ma réponse sous une observation de son journal : écrire, modifier, retirer. */
export function ReponseObservation({
  clienteId,
  jour,
  prenom,
  reponse,
  reponduLe,
  vueLe,
}: {
  clienteId: string;
  jour: string;
  prenom: string;
  reponse: string | null;
  reponduLe: string | null;
  vueLe: string | null;
}) {
  const [actuelle, setActuelle] = useState(reponse);
  const [ouvert, setOuvert] = useState(false);
  const [brouillon, setBrouillon] = useState(reponse ?? "");
  const [etat, setEtat] = useState<EtatReponseObservation>({});
  const [enCours, demarrer] = useTransition();
  const envoyer = (texte: string) =>
    demarrer(async () => {
      const r = await repondreObservation(clienteId, jour, texte);
      setEtat(r);
      if (!r.erreur) {
        setActuelle(r.reponse ?? null);
        setBrouillon(r.reponse ?? "");
        setOuvert(false);
      }
    });

  if (ouvert) {
    return (
      <form
        className="flex flex-col gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (brouillon.trim()) envoyer(brouillon);
        }}
      >
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium">Ta réponse à {prenom || "ta cliente"}</span>
          <textarea
            value={brouillon}
            onChange={(e) => setBrouillon(e.target.value)}
            required
            maxLength={2000}
            rows={3}
            autoFocus
            placeholder="Un mot pour l’encourager, un conseil…"
            className="rounded-xl border border-ligne bg-white px-4 py-3 text-[15.5px] focus:border-chocolat focus:outline-none focus:ring-2 focus:ring-accent-pale"
          />
        </label>
        <p className="text-[13px] text-texte-2">Elle la lit sous cette journée, dans son journal. {actuelle ? "" : "Elle reçoit une notification sur son téléphone."}</p>
        {etat.erreur && <Message ton="erreur">{etat.erreur}</Message>}
        <div className="flex flex-wrap gap-3">
          <Bouton type="submit" disabled={enCours || !brouillon.trim()}>
            {enCours ? "Envoi…" : actuelle ? "Enregistrer" : "Envoyer ma réponse"}
          </Bouton>
          <Bouton type="button" variante="contour" disabled={enCours} onClick={() => { setOuvert(false); setBrouillon(actuelle ?? ""); setEtat({}); }}>
            Annuler
          </Bouton>
        </div>
      </form>
    );
  }
  if (!actuelle) {
    return (
      <div className="flex flex-col gap-2">
        {etat.succes && <Message ton="succes">{etat.succes}</Message>}
        <Bouton variante="contour" className="min-h-10 w-fit" onClick={() => setOuvert(true)}>
          💌 Répondre
        </Bouton>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-2 rounded-xl bg-accent-pale/50 px-4 py-3">
      <p className="text-[12.5px] font-medium text-texte-2">
        Ta réponse{reponduLe && actuelle === reponse ? ` · ${quand.format(new Date(reponduLe))}` : ""}
        {actuelle === reponse && vueLe ? " · lue ✓" : " · pas encore lue"}
      </p>
      <p className="whitespace-pre-line text-[14.5px]">{actuelle}</p>
      {etat.succes && <Message ton="succes">{etat.succes}</Message>}
      {etat.erreur && <Message ton="erreur">{etat.erreur}</Message>}
      <div className="flex flex-wrap gap-4 text-[13.5px]">
        <button type="button" className="underline underline-offset-4" onClick={() => setOuvert(true)}>
          Modifier
        </button>
        <button type="button" className="text-texte-2 underline underline-offset-4" disabled={enCours} onClick={() => envoyer("")}>
          Retirer
        </button>
      </div>
    </div>
  );
}
