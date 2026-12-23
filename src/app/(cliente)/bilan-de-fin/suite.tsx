"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Bouton, Message, classesBouton, cx } from "@/components/ui";
import { demanderSuite, type EtatSuite } from "@/app/bilan-fin-actions";
import { estLienWhatsApp, lienContactAvecMessage, messageSuite, type Offre } from "@/lib/bilan-fin";

type Props = {
  texte: string;
  offres: Offre[];
  demandees: string[];
  prenom: string;
  /** Lien « En parler avec Cindy » des réglages (WhatsApp de préférence). */
  lienContact: string | null;
  /** Aperçu côté coach : même rendu, mais rien n'est enregistré. */
  apercu?: boolean;
};

/**
 * Bloc « Continuer avec moi » : le texte et les offres de Cindy.
 * Un clic sur une offre ouvre WhatsApp avec un message déjà écrit ET prévient Cindy dans l'appli.
 * Sans lien de contact : « Ça m'intéresse » seul, comme avant.
 */
export function BlocSuite({ texte, offres, demandees, prenom, lienContact, apercu = false }: Props) {
  const [faites, setFaites] = useState(demandees);
  const [etat, setEtat] = useState<EtatSuite>({});
  const [enCours, demarrer] = useTransition();
  const whatsapp = estLienWhatsApp(lienContact);
  const libelleContact = whatsapp ? "M’écrire sur WhatsApp" : "M’écrire";
  if (!offres.length && !texte) return null;

  const enregistrer = (titre: string) => {
    if (apercu || faites.includes(titre)) return;
    demarrer(async () => {
      const r = await demanderSuite(titre);
      if (r.erreur) setEtat(r);
      else setFaites((f) => [...f, titre]);
    });
  };

  const general = lienContactAvecMessage(lienContact, messageSuite(prenom));
  return (
    <section aria-labelledby="titre-suite" className="flex flex-col gap-4 rounded-bloc bg-blanc-casse p-5 shadow-douce">
      <h2 id="titre-suite" className="font-titre text-[22px] font-bold">
        Continuer avec moi
      </h2>
      {texte && <p className="whitespace-pre-line text-[15.5px] leading-relaxed">{texte}</p>}
      {offres.length > 0 && (
        <ul className="flex flex-col gap-3">
          {offres.map((o) => {
            const fait = faites.includes(o.titre);
            const lien = lienContactAvecMessage(lienContact, messageSuite(prenom, o.titre));
            return (
              <li key={o.titre} className="flex flex-col gap-2 rounded-carte border border-ligne bg-white/70 p-4">
                <span className="font-medium">{o.titre}</span>
                {o.description && <span className="whitespace-pre-line text-[14.5px] text-texte-2">{o.description}</span>}
                {fait && <span className="text-[14px] font-medium text-succes">Demande bien reçue ✓ Je reviens vers toi très vite.</span>}
                {lien ? (
                  <a
                    href={lien}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => enregistrer(o.titre)}
                    className={cx(classesBouton(fait ? "contour" : "principal"), "w-fit")}
                  >
                    {fait ? libelleContact : "Ça m’intéresse 💬"}
                  </a>
                ) : (
                  !fait && (
                    <Bouton className="w-fit" disabled={enCours || apercu} onClick={() => enregistrer(o.titre)}>
                      Ça m’intéresse
                    </Bouton>
                  )
                )}
              </li>
            );
          })}
        </ul>
      )}
      {offres.length === 0 && general && (
        <a href={general} target="_blank" rel="noopener noreferrer" className={cx(classesBouton("principal"), "w-fit")}>
          J’ai envie de continuer 💬
        </a>
      )}
      {lienContact && whatsapp && !apercu && (
        <p className="text-[13.5px] text-texte-2">Le bouton ouvre notre conversation WhatsApp avec un petit message déjà écrit : tu n’as plus qu’à l’envoyer.</p>
      )}
      {apercu && !general && (
        <Message ton="info">
          Pour que le bouton ouvre ta conversation WhatsApp, ajoute ton lien (https://wa.me/33…) dans{" "}
          <Link href="/coach/reglages" className="underline underline-offset-4">
            Réglages → Lien « En parler avec Cindy »
          </Link>
          .
        </Message>
      )}
      {apercu && general && !whatsapp && (
        <Message ton="info">Ton lien de contact n’est pas un lien WhatsApp : le message ne pourra pas être pré-écrit. Mets plutôt https://wa.me/33… dans Réglages.</Message>
      )}
      {etat.erreur && <Message ton="erreur">{etat.erreur}</Message>}
    </section>
  );
}
