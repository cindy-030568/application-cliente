"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useTransition, startTransition } from "react";
import { Bouton, CaseACocher, Carte, Champ, Message, ZoneTexte } from "@/components/ui";
import { isoVersParis } from "@/lib/lien-coach";
import type { Visio } from "@/lib/lien-coach-serveur";
import { enregistrerVisio, supprimerVisio } from "../actions";

/** Une visio : date et heure (Paris), lien, puis le replay YouTube. */
export function FormulaireVisio({ visio }: { visio: Visio | null }) {
  const router = useRouter();
  const [etat, envoyer, enCours] = useActionState(enregistrerVisio.bind(null, visio?.id ?? null), {});
  const [suppression, demarrer] = useTransition();
  useEffect(() => {
    if (!visio && etat.id) router.push(`/coach/lien/visios/${etat.id}`);
  }, [etat.id, visio, router]);
  const p = visio ? isoVersParis(visio.debut) : null;
  return (
    <form
      // Envoi « à la main » : en cas d'erreur, ce qui a été tapé reste dans le formulaire.
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startTransition(() => envoyer(fd));
      }}
      className="flex flex-col gap-4"
    >
      <Carte className="flex flex-col gap-4">
        <Champ label="Titre" name="titre" required maxLength={120} defaultValue={visio?.titre ?? ""} placeholder="Visio de janvier : mieux dormir" />
        <div className="grid gap-4 sm:grid-cols-3">
          <Champ label="Jour" name="jour" type="date" required defaultValue={p?.jour ?? ""} />
          <Champ label="Heure (heure de Paris)" name="heure" type="time" required defaultValue={p?.heure ?? "19:30"} />
          <Champ label="Durée (minutes)" name="duree" type="number" min={10} max={240} defaultValue={String(visio?.duree_minutes ?? 60)} />
        </div>
        <Champ label="Lien de la visio (Google Meet, Zoom…)" name="lien" type="url" defaultValue={visio?.lien ?? ""} placeholder="https://meet.google.com/…" aide="Il s’affiche chez tes clientes 15 minutes avant le début." />
        <ZoneTexte label="Description (facultatif)" name="description" maxLength={2000} defaultValue={visio?.description ?? ""} placeholder="Au programme : …" />
        <Champ
          label="Replay : lien de la vidéo YouTube (après la visio)"
          name="replay"
          defaultValue={visio?.replay_youtube ? `https://youtu.be/${visio.replay_youtube}` : ""}
          placeholder="https://youtu.be/…"
          aide="Mets ta vidéo en « Non répertoriée » sur YouTube : seules celles qui ont l’appli la verront."
        />
        <CaseACocher name="publie" label="Publiée : visible par tes clientes et tes abonnées (rappels la veille et 1 h avant)" defaultChecked={visio?.publie ?? false} />
      </Carte>
      {etat.erreur && <Message ton="erreur">{etat.erreur}</Message>}
      {etat.succes && <Message ton="succes">{etat.succes}</Message>}
      <div className="flex flex-wrap gap-3">
        <Bouton type="submit" disabled={enCours}>
          {enCours ? "Enregistrement…" : visio ? "Enregistrer" : "Créer la visio"}
        </Bouton>
        {visio && (
          <Bouton
            type="button"
            variante="discret"
            disabled={suppression}
            onClick={() => {
              if (!window.confirm("Supprimer cette visio (et son replay) ?")) return;
              demarrer(async () => {
                const r = await supprimerVisio(visio.id);
                if (!r.erreur) router.push("/coach/lien/visios");
              });
            }}
          >
            Supprimer
          </Bouton>
        )}
      </div>
    </form>
  );
}
