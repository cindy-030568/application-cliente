import Link from "next/link";
import type { SupabaseClient } from "@supabase/supabase-js";
import { LecteurYoutube } from "@/components/video/lecteur-youtube";
import { Carte } from "@/components/ui";
import { actionDeLaSemaine, dateVisio, libelleMois } from "@/lib/lien-coach";
import { chargerAvecCindy, lireTheme, lireVisios } from "@/lib/lien-coach-serveur";
import { moisDe } from "@/lib/lien-coach";
import { ActionsTheme, FormulaireQuestion, RetirerQuestion } from "./interactions";

type Espace = "coaching" | "abonnee";
const lienRessource = (espace: Espace, id: string) => (espace === "abonnee" ? `/espace/ressources/${id}` : `/ressources/${id}`);
const lienRecette = (espace: Espace, r: { id: string; titre: string }) => (espace === "abonnee" ? `/espace/recettes/${r.id}` : `/recettes?q=${encodeURIComponent(r.titre)}`);
const dateCourte = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", timeZone: "Europe/Paris" });

/** « Avec Cindy » : le thème du mois, la visio et ses replays, « Ma question à Cindy ». */
export async function AvecCindy({ supabase, moi, aujourdhui, espace }: { supabase: SupabaseClient; moi: string; aujourdhui: string; espace: Espace }) {
  const d = await chargerAvecCindy(supabase, moi, aujourdhui);
  const semaine = d.theme ? actionDeLaSemaine(aujourdhui, d.theme.actions.length) : null;
  const audio = d.theme?.audio_id ? d.ressources.find((r) => r.id === d.theme!.audio_id) : null;
  const fiches = d.ressources.filter((r) => r.id !== d.theme?.audio_id);
  const etat = d.etatProchaine;

  return (
    <div className="flex flex-col gap-6">
      <section aria-labelledby="titre-theme" className="flex flex-col gap-3">
        <h2 id="titre-theme" className="font-titre text-[22px] font-bold">
          🌿 Le thème de {libelleMois(d.mois).split(" ")[0]}
        </h2>
        {!d.theme ? (
          <p className="text-[15px] text-texte-2">Le thème du mois arrive très bientôt.</p>
        ) : (
          <Carte className="flex flex-col gap-4">
            <h3 className="font-titre text-[24px] font-bold leading-tight">{d.theme.titre}</h3>
            {d.theme.intro && <p className="whitespace-pre-line text-[15.5px] leading-relaxed">{d.theme.intro}</p>}
            {audio && (
              <Link href={lienRessource(espace, audio.id)} className="inline-flex w-fit items-center gap-2 rounded-full bg-chocolat px-4 py-2 text-[14.5px] font-medium text-creme">
                🎧 Écouter : {audio.titre}
              </Link>
            )}
            {d.theme.actions.length > 0 && (
              <div className="flex flex-col gap-2">
                <p className="text-[13px] font-medium uppercase tracking-[0.12em] text-caramel-texte">Une petite action par semaine</p>
                <ActionsTheme themeId={d.theme.id} actions={d.theme.actions} faites={[...d.faites]} semaine={semaine} />
              </div>
            )}
            {(fiches.length > 0 || d.recettes.length > 0) && (
              <div className="flex flex-col gap-2">
                <p className="text-[13px] font-medium uppercase tracking-[0.12em] text-caramel-texte">Pour aller plus loin</p>
                <ul className="flex flex-col gap-1.5 text-[15px]">
                  {fiches.map((r) => (
                    <li key={r.id}>
                      <Link href={lienRessource(espace, r.id)} className="underline underline-offset-4">
                        📄 {r.titre}
                      </Link>
                    </li>
                  ))}
                  {d.recettes.map((r) => (
                    <li key={r.id}>
                      <Link href={lienRecette(espace, r)} className="underline underline-offset-4">
                        🍽️ {r.titre}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </Carte>
        )}
      </section>

      <section aria-labelledby="titre-visio" className="flex flex-col gap-3">
        <h2 id="titre-visio" className="font-titre text-[22px] font-bold">
          🎥 La visio du mois
        </h2>
        {!d.prochaine ? (
          <p className="text-[15px] text-texte-2">La date de la prochaine visio arrive bientôt.</p>
        ) : (
          <Carte className="flex flex-col gap-3">
            <p className="text-[13px] font-medium uppercase tracking-[0.12em] text-caramel-texte first-letter:uppercase">{dateVisio(d.prochaine.debut)}</p>
            <h3 className="font-titre text-[20px] font-bold leading-tight">{d.prochaine.titre}</h3>
            {d.prochaine.description && <p className="whitespace-pre-line text-[15px] leading-relaxed">{d.prochaine.description}</p>}
            {d.prochaine.lien && etat === "en_cours" ? (
              <a href={d.prochaine.lien} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 items-center justify-center rounded-full bg-accent px-6 font-medium text-white">
                Rejoindre la visio
              </a>
            ) : (
              <p className="text-[14px] text-texte-2">Le lien pour la rejoindre apparaît ici 15 minutes avant. Je te préviens la veille et 1 h avant 🔔</p>
            )}
          </Carte>
        )}
        {d.replays.length > 0 && (
          <div className="flex flex-col gap-3">
            <h3 className="text-[13px] font-medium uppercase tracking-[0.12em] text-caramel-texte">Les replays</h3>
            {d.replays.map((v) => (
              <div key={v.id} className="flex flex-col gap-1.5">
                <LecteurYoutube id={v.replay_youtube!} titre={v.titre} />
                <p className="text-[14.5px]">
                  <span className="font-medium">{v.titre}</span>
                  <span className="text-texte-2"> · {dateCourte.format(new Date(v.debut))}</span>
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      <section aria-labelledby="titre-question" className="flex flex-col gap-3">
        <h2 id="titre-question" className="font-titre text-[22px] font-bold">
          💬 Ma question à Cindy
        </h2>
        <Carte className="flex flex-col gap-3">
          {!d.maQuestion ? (
            <FormulaireQuestion />
          ) : (
            <>
              <p className="text-[13px] font-medium uppercase tracking-[0.12em] text-caramel-texte">Ta question de {libelleMois(d.mois).split(" ")[0]}</p>
              <p className="whitespace-pre-line text-[15.5px] italic">« {d.maQuestion.question} »</p>
              {d.maQuestion.statut === "en_attente" && (
                <>
                  <p className="text-[14px] text-texte-2">Je te réponds très vite : tu recevras une notification.</p>
                  <RetirerQuestion id={d.maQuestion.id} />
                </>
              )}
              {d.maQuestion.statut === "publiee" && <p className="text-[14px] text-texte-2">J’y ai répondu, juste en dessous 💛</p>}
              {d.maQuestion.statut === "visio" && <p className="text-[14px] text-texte-2">J’y réponds pendant la visio du mois (et dans son replay) 🎥</p>}
              {d.maQuestion.statut === "privee" && d.maQuestion.reponse && (
                <div className="rounded-xl bg-chocolat p-4 text-creme">
                  <p className="font-main text-[20px] leading-none text-caramel-clair">Ma réponse</p>
                  <p className="mt-1 whitespace-pre-line text-[15px] leading-relaxed">{d.maQuestion.reponse}</p>
                </div>
              )}
            </>
          )}
        </Carte>
        {d.publiees.length > 0 && (
          <div className="flex flex-col gap-3">
            <h3 className="text-[13px] font-medium uppercase tracking-[0.12em] text-caramel-texte">Vos questions, mes réponses</h3>
            {d.publiees.map((q) => (
              <details key={q.id} className="group rounded-carte bg-blanc-casse p-4 shadow-douce">
                <summary className="cursor-pointer list-none text-[15.5px] font-medium">
                  « {q.question} »<span className="ml-1 text-texte-2 group-open:hidden"> · voir ma réponse</span>
                </summary>
                <p className="mt-3 whitespace-pre-line text-[15px] leading-relaxed">{q.reponse}</p>
              </details>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

/** Encart d'accueil : le thème du mois (action de la semaine) et la prochaine visio. */
export async function CarteAvecCindy({ supabase, aujourdhui, href }: { supabase: SupabaseClient; aujourdhui: string; href: string }) {
  const [theme, { prochaine }] = await Promise.all([lireTheme(supabase, moisDe(aujourdhui)), lireVisios(supabase)]);
  if (!theme && !prochaine) return null;
  const i = theme ? actionDeLaSemaine(aujourdhui, theme.actions.length) : null;
  return (
    <Link href={href} className="flex flex-col gap-2 rounded-carte bg-blanc-casse p-4 shadow-douce apparition">
      <span className="text-[12px] font-medium uppercase tracking-[0.14em] text-caramel-texte">Avec Cindy</span>
      {theme && (
        <span className="flex flex-col">
          <span className="font-titre text-[19px] font-bold leading-tight">🌿 {theme.titre}</span>
          {i !== null && <span className="text-[14px] text-texte-2">Cette semaine : {theme.actions[i]}</span>}
        </span>
      )}
      {prochaine && <span className="text-[14px]">🎥 Visio {dateVisio(prochaine.debut)}</span>}
    </Link>
  );
}
