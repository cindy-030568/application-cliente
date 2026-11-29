"use client";

import { useState, useTransition } from "react";
import { Bouton, Message } from "@/components/ui";
import { annulerReouverture, rouvrirBilan, type EtatRetour } from "../actions";

const dateHeure = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" });

/** Rouvrir le bilan pour que la cliente le complète (avec un mot facultatif), ou annuler. */
export function ReouvrirBilan({
  bilanId,
  prenom,
  rouvertLe,
  rouvertMot,
  completeLe,
}: {
  bilanId: string;
  prenom: string;
  rouvertLe: string | null;
  rouvertMot: string | null;
  completeLe: string | null;
}) {
  const [ouvert, setOuvert] = useState(false);
  const [mot, setMot] = useState("");
  const [etat, setEtat] = useState<EtatRetour>({});
  const [enCours, demarrer] = useTransition();
  const enAttente = Boolean(rouvertLe && !completeLe);
  const lancer = (f: () => Promise<EtatRetour>) =>
    demarrer(async () => {
      const r = await f();
      setEtat(r);
      if (r.succes) setOuvert(false);
    });

  return (
    <div className="flex flex-col gap-3 border-t border-ligne pt-4">
      <h2 className="font-titre text-lg font-bold">Rouvrir pour {prenom || "ta cliente"}</h2>
      {enAttente ? (
        <>
          <p className="text-[14px]">
            Rouvert le {dateHeure.format(new Date(rouvertLe!))} : {prenom || "elle"} peut le compléter, puis te le renvoyer. Il reviendra alors dans « À traiter ».
          </p>
          {rouvertMot && <p className="rounded-xl bg-sable/50 p-3 text-[14px] italic">« {rouvertMot} »</p>}
          <Bouton type="button" variante="contour" disabled={enCours} onClick={() => lancer(() => annulerReouverture(bilanId))}>
            Annuler la réouverture
          </Bouton>
        </>
      ) : ouvert ? (
        <>
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-medium">Un mot pour elle (facultatif)</span>
            <textarea
              value={mot}
              onChange={(e) => setMot(e.target.value.slice(0, 500))}
              rows={3}
              maxLength={500}
              placeholder="Pense à ajouter tes photos et ta question sur la digestion 💛"
              className="rounded-xl border border-ligne bg-white px-3 py-2 text-[15px]"
            />
          </label>
          <div className="flex flex-wrap gap-2">
            <Bouton type="button" disabled={enCours} onClick={() => lancer(() => rouvrirBilan(bilanId, mot))}>
              {enCours ? "Envoi…" : "Rouvrir et la prévenir"}
            </Bouton>
            <Bouton type="button" variante="discret" onClick={() => setOuvert(false)}>
              Annuler
            </Bouton>
          </div>
        </>
      ) : (
        <>
          <p className="text-[14px] text-texte-2">
            Envoyé trop vite ou incomplet ? Rouvre-le : elle reçoit une notification, le complète et te le renvoie.
            {completeLe && ` Dernière réouverture complétée le ${dateHeure.format(new Date(completeLe))}.`}
          </p>
          <Bouton type="button" variante="contour" onClick={() => setOuvert(true)}>
            Rouvrir le bilan
          </Bouton>
        </>
      )}
      {etat.erreur && <Message ton="erreur">{etat.erreur}</Message>}
      {etat.succes && <Message ton="succes">{etat.succes}</Message>}
    </div>
  );
}
