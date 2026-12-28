import type { Metadata } from "next";
import Link from "next/link";
import { IconeRetour } from "@/components/icones";
import { Carte, Etiquette, Message, Surtitre, classesBouton } from "@/components/ui";
import { exigerCoach } from "@/lib/auth";
import type { ReponseArrivee } from "@/lib/questionnaire";
import { syntheseChoix } from "@/lib/questionnaire-fin";
import { chargerQuestionsFin } from "@/lib/questionnaire-serveur";
import { BoutonQuestionnaireLu, ListeReponses } from "./boutons";

export const metadata: Metadata = { title: "Questionnaires de fin" };

type Envoi = { cliente_id: string; reponses: ReponseArrivee[]; envoye_le: string; lu_le: string | null; clientes: { profils: { prenom: string; nom: string } } | null };
const quand = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Paris" });

/** Toutes les réponses au questionnaire de fin de coaching : la synthèse des choix, puis chaque questionnaire. */
export default async function PageQuestionnairesFin() {
  const { supabase } = await exigerCoach();
  const [{ data, error }, questions] = await Promise.all([
    supabase
      .from("reponses_fin")
      .select("cliente_id, reponses, envoye_le, lu_le, clientes(profils(prenom, nom))")
      .order("envoye_le", { ascending: false })
      .returns<Envoi[]>(),
    chargerQuestionsFin(supabase, true),
  ]);
  const envois = data ?? [];
  const synthese = syntheseChoix(questions, envois.map((e) => e.reponses));
  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <Link href="/coach/avis" className="inline-flex items-center gap-1 text-[14px] text-texte-2">
        <IconeRetour className="size-4" /> Témoignages
      </Link>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Surtitre>Avis</Surtitre>
          <h1 className="font-titre text-[34px] font-bold leading-tight">Questionnaires de fin de coaching</h1>
          <p className="mt-1 text-[15px] text-texte-2">
            Ce que tes clientes pensent de ton accompagnement, en fin de coaching. Ces réponses restent privées : elles ne sont jamais publiées.
          </p>
        </div>
        <Link href="/coach/reglages/questionnaire-fin" className={classesBouton("contour")}>
          Modifier les questions
        </Link>
      </div>
      {error ? (
        <Message ton="info">Fais d’abord la mise à jour de la base : fichier 0057_questionnaire_fin.sql (voir le guide).</Message>
      ) : envois.length === 0 ? (
        <p className="text-[15px] text-texte-2">Aucun questionnaire reçu pour l’instant. Tes clientes le voient 10 jours avant la fin de leur coaching.</p>
      ) : (
        <>
          {synthese.length > 0 && (
            <section className="flex flex-col gap-3" aria-labelledby="titre-synthese">
              <h2 id="titre-synthese" className="font-titre text-[22px] font-bold">
                En résumé · {envois.length} questionnaire{envois.length > 1 ? "s" : ""}
              </h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {synthese.map((s) => (
                  <Carte key={s.question} className="flex flex-col gap-2">
                    <h3 className="font-medium">{s.question}</h3>
                    <ul className="flex flex-col gap-1.5">
                      {s.choix.map((c) => (
                        <li key={c.libelle} className="flex flex-col gap-1">
                          <span className="flex justify-between gap-3 text-[14px]">
                            <span>{c.libelle}</span>
                            <span className="font-medium tabular-nums">{c.nombre}</span>
                          </span>
                          <span className="h-1.5 overflow-hidden rounded-full bg-sable" aria-hidden>
                            <span className="block h-full rounded-full bg-accent" style={{ width: `${Math.round((c.nombre / s.total) * 100)}%` }} />
                          </span>
                        </li>
                      ))}
                    </ul>
                  </Carte>
                ))}
              </div>
            </section>
          )}
          <section className="flex flex-col gap-3" aria-labelledby="titre-reponses">
            <h2 id="titre-reponses" className="font-titre text-[22px] font-bold">
              Chaque questionnaire
            </h2>
            {envois.map((e) => {
              const nom = e.clientes ? `${e.clientes.profils.prenom} ${e.clientes.profils.nom}`.trim() : "Cliente";
              return (
                <Carte key={e.cliente_id} className="flex flex-col gap-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Link href={`/coach/clientes/${e.cliente_id}#questionnaire-fin`} className="font-titre text-[19px] font-bold underline-offset-4 hover:underline">
                      {nom}
                    </Link>
                    <span className="flex items-center gap-2 text-[13.5px] text-texte-2">
                      {!e.lu_le && <Etiquette>Nouveau</Etiquette>}
                      {quand.format(new Date(e.envoye_le))}
                    </span>
                  </div>
                  <ListeReponses reponses={e.reponses} />
                  {e.lu_le ? <span className="text-[13.5px] text-succes">Lu ✓</span> : <BoutonQuestionnaireLu clienteId={e.cliente_id} />}
                </Carte>
              );
            })}
          </section>
        </>
      )}
    </div>
  );
}
