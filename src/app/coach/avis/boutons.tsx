"use client";

import { useActionState, useState, useTransition } from "react";
import { BoutonEnvoi } from "@/components/bouton-envoi";
import { Bouton, Champ, Message } from "@/components/ui";
import { enregistrerLienInscription, marquerRecompense, repondreAvis, supprimerAvisCoach, type EtatAvisCoach } from "./actions";

export function BoutonSupprimerAvis({ id }: { id: string }) {
  const [etat, setEtat] = useState<EtatAvisCoach>({});
  const [enCours, demarrer] = useTransition();
  if (etat.succes) return <span className="text-[13px] text-texte-2">Supprimé</span>;
  return (
    <>
      <Bouton
        variante="discret"
        disabled={enCours}
        onClick={() => {
          if (window.confirm("Supprimer ce témoignage ?")) demarrer(async () => setEtat(await supprimerAvisCoach(id)));
        }}
      >
        Supprimer
      </Bouton>
      {etat.erreur && <Message ton="erreur">{etat.erreur}</Message>}
    </>
  );
}

const quandReponse = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", timeZone: "Europe/Paris" });

/** Ta réponse sous le témoignage : écrire, modifier ou retirer. Elle la lit dans « Mes témoignages ». */
export function ReponseAvis({ id, prenom, reponse, reponduLe, vueLe }: { id: string; prenom: string; reponse: string | null; reponduLe: string | null; vueLe: string | null }) {
  const [actuelle, setActuelle] = useState(reponse);
  const [ouvert, setOuvert] = useState(false);
  const [brouillon, setBrouillon] = useState(reponse ?? "");
  const [etat, setEtat] = useState<EtatAvisCoach>({});
  const [enCours, demarrer] = useTransition();
  const envoyer = (texte: string) =>
    demarrer(async () => {
      const r = await repondreAvis(id, texte);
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
            rows={4}
            autoFocus
            placeholder="Un petit mot pour la remercier…"
            className="rounded-xl border border-ligne bg-white px-4 py-3 text-[15.5px] focus:border-chocolat focus:outline-none focus:ring-2 focus:ring-accent-pale"
          />
        </label>
        <p className="text-[13px] text-texte-2">Elle seule la voit (jamais publiée). {actuelle ? "" : "Elle reçoit une notification sur son téléphone."}</p>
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
        <Bouton variante="contour" className="w-fit" onClick={() => setOuvert(true)}>
          💌 Répondre
        </Bouton>
      </div>
    );
  }
  const datee = actuelle === reponse && reponduLe;
  return (
    <div className="flex flex-col gap-2 rounded-xl bg-sable/50 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-texte-2">
        <span className="font-medium text-texte">💌 Ta réponse{datee ? ` du ${quandReponse.format(new Date(reponduLe))}` : ""}</span>
        <span>{actuelle === reponse && vueLe ? "Lue ✓" : "Pas encore lue"}</span>
      </div>
      <p className="whitespace-pre-line text-[15px]">{actuelle}</p>
      {etat.erreur && <Message ton="erreur">{etat.erreur}</Message>}
      {etat.succes && <Message ton="succes">{etat.succes}</Message>}
      <div className="flex flex-wrap gap-4">
        <Bouton variante="discret" disabled={enCours} onClick={() => { setEtat({}); setOuvert(true); }}>
          Modifier
        </Bouton>
        <Bouton
          variante="discret"
          disabled={enCours}
          onClick={() => {
            if (window.confirm("Retirer ta réponse ?")) envoyer("");
          }}
        >
          Retirer ma réponse
        </Bouton>
      </div>
    </div>
  );
}

export function CaseRecompense({ id, donnee }: { id: string; donnee: boolean }) {
  const [valeur, setValeur] = useState(donnee);
  const [erreur, setErreur] = useState<string>();
  const [enCours, demarrer] = useTransition();
  return (
    <label className="flex cursor-pointer items-center gap-2 text-[14px]">
      <input
        type="checkbox"
        checked={valeur}
        disabled={enCours}
        onChange={(e) => {
          const v = e.target.checked;
          setValeur(v);
          demarrer(async () => {
            const r = await marquerRecompense(id, v);
            if (r.erreur) {
              setValeur(!v);
              setErreur(r.erreur);
            }
          });
        }}
        className="size-5 accent-[var(--accent)]"
      />
      Récompense donnée
      {erreur && <span className="text-erreur">{erreur}</span>}
    </label>
  );
}

export function FormulaireLienInscription({ lien }: { lien: string | null }) {
  const [etat, envoyer] = useActionState<EtatAvisCoach, FormData>(enregistrerLienInscription, {});
  return (
    <form action={envoyer} className="flex flex-col gap-3">
      <Champ
        label="Lien de ton formulaire d’inscription (Tally)"
        name="lien_inscription"
        type="url"
        defaultValue={lien ?? ""}
        placeholder="https://tally.so/r/…"
        aide="Chaque cliente reçoit ce lien avec son code de parrainage au bout (?parrain=CODE)."
      />
      {etat.erreur && <Message ton="erreur">{etat.erreur}</Message>}
      {etat.succes && <Message ton="succes">{etat.succes}</Message>}
      <BoutonEnvoi variante="contour">Enregistrer</BoutonEnvoi>
    </form>
  );
}
