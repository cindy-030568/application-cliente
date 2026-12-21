"use client";

import { useActionState } from "react";
import { BoutonEnvoi } from "@/components/bouton-envoi";
import { Message } from "@/components/ui";
import { prevenirSansSport, type EtatExpress } from "./actions";

/** Notification aux clientes sans suivi sport : « les séances express sont pour toi aussi ». */
export function PrevenirSansSport({ message, nombre }: { message: string; nombre: number | null }) {
  const [etat, envoyer] = useActionState<EtatExpress, FormData>(prevenirSansSport, {});
  return (
    <form
      action={envoyer}
      onSubmit={(e) => {
        if (!window.confirm("Envoyer cette notification à tes clientes sans suivi sport ?")) e.preventDefault();
      }}
      className="flex flex-col gap-3"
    >
      <p className="text-[14px] text-texte-2">
        Elles ont accès aux séances express, avec une carte sur leur accueil.
        {nombre !== null && ` Elles sont ${nombre} en ce moment.`} Seules ces clientes reçoivent la notification ; en la touchant, elles arrivent sur les séances express.
      </p>
      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-medium">Ton message</span>
        <textarea
          name="texte"
          required
          maxLength={300}
          rows={6}
          defaultValue={message}
          className="rounded-xl border border-ligne bg-white px-4 py-3 text-[16px] text-chocolat focus:border-chocolat focus:outline-none focus:ring-2 focus:ring-accent-pale"
        />
      </label>
      {etat.erreur && <Message ton="erreur">{etat.erreur}</Message>}
      {etat.succes && <Message ton="succes">{etat.succes}</Message>}
      <BoutonEnvoi enCours="Envoi…" className="self-start">
        Envoyer la notification
      </BoutonEnvoi>
    </form>
  );
}
