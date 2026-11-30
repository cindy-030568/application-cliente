"use client";

import { useActionState, startTransition } from "react";
import { Bouton, CaseACocher, Carte, Champ, Message, ZoneTexte } from "@/components/ui";
import type { Theme } from "@/lib/lien-coach-serveur";
import { enregistrerTheme } from "../../actions";

type RessourceChoix = { id: string; titre: string; audio: boolean; pourAbonnees: boolean };

/** Le thème du mois : titre, ton mot, un audio, 4 actions (une par semaine), des fiches et recettes. */
export function FormulaireTheme({ mois, theme, ressources, recettes }: { mois: string; theme: Theme | null; ressources: RessourceChoix[]; recettes: { id: string; titre: string }[] }) {
  const [etat, envoyer, enCours] = useActionState(enregistrerTheme.bind(null, mois), {});
  const audios = ressources.filter((r) => r.audio);
  return (
    <form
      // Envoi « à la main » : en cas d'erreur, ce qui a été tapé reste dans le formulaire.
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startTransition(() => envoyer(fd));
      }}
      className="flex flex-col gap-5"
    >
      <Carte className="flex flex-col gap-4">
        <Champ label="Titre du thème" name="titre" required maxLength={100} defaultValue={theme?.titre ?? ""} placeholder="Mieux dormir" />
        <ZoneTexte label="Mon mot pour lancer le thème" name="intro" maxLength={4000} defaultValue={theme?.intro ?? ""} className="[&_textarea]:min-h-36" placeholder="Ce mois-ci, on prend soin de notre sommeil…" />
        <div className="flex flex-col gap-1.5">
          <label htmlFor="audio_id" className="text-sm font-medium">
            Un audio (facultatif)
          </label>
          <select id="audio_id" name="audio_id" defaultValue={theme?.audio_id ?? ""} className="rounded-xl border border-ligne bg-white px-3 py-2.5 text-[15px]">
            <option value="">— Aucun —</option>
            {audios.map((r) => (
              <option key={r.id} value={r.id}>
                {r.titre}
                {r.pourAbonnees ? "" : " (coachées seulement)"}
              </option>
            ))}
          </select>
          <p className="text-[12.5px] text-texte-2">Choisis parmi tes ressources audio. Pour que tes abonnées l’écoutent aussi, coche-la « Aussi pour les abonnées » dans Ressources.</p>
        </div>
        <ZoneTexte
          label="Une action par semaine (une par ligne, 5 au plus)"
          name="actions"
          defaultValue={(theme?.actions ?? []).join("\n")}
          className="[&_textarea]:min-h-32"
          placeholder={"Semaine 1 : me coucher à heure fixe\nSemaine 2 : pas d’écran 30 min avant de dormir\nSemaine 3 : une tisane le soir\nSemaine 4 : 10 min de respiration"}
        />
      </Carte>

      <Carte className="flex flex-col gap-3">
        <h2 className="font-titre text-lg font-bold">Pour aller plus loin (8 au plus de chaque)</h2>
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 text-sm font-medium">Fiches</legend>
          <div className="grid max-h-56 gap-2 overflow-y-auto rounded-xl bg-creme/60 p-3 sm:grid-cols-2">
            {ressources.map((r) => (
              <CaseACocher key={r.id} name="ressource_ids" value={r.id} label={`${r.titre}${r.pourAbonnees ? "" : " · coachées"}`} defaultChecked={theme?.ressource_ids.includes(r.id)} />
            ))}
          </div>
        </fieldset>
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 text-sm font-medium">Recettes</legend>
          <div className="grid max-h-56 gap-2 overflow-y-auto rounded-xl bg-creme/60 p-3 sm:grid-cols-2">
            {recettes.map((r) => (
              <CaseACocher key={r.id} name="recette_ids" value={r.id} label={r.titre} defaultChecked={theme?.recette_ids.includes(r.id)} />
            ))}
          </div>
        </fieldset>
        <p className="text-[12.5px] text-texte-2">Une fiche « coachées » n’apparaît pas chez tes abonnées.</p>
      </Carte>

      <CaseACocher name="publie" label="Publié : visible par tes clientes et tes abonnées" defaultChecked={theme?.publie ?? false} />
      {etat.erreur && <Message ton="erreur">{etat.erreur}</Message>}
      {etat.succes && <Message ton="succes">{etat.succes}</Message>}
      <Bouton type="submit" disabled={enCours} className="w-fit">
        {enCours ? "Enregistrement…" : "Enregistrer le thème"}
      </Bouton>
    </form>
  );
}
