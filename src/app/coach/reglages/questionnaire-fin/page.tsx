import type { Metadata } from "next";
import Link from "next/link";
import { IconeRetour } from "@/components/icones";
import { Carte, Message } from "@/components/ui";
import { exigerCoach } from "@/lib/auth";
import { parSection } from "@/lib/questionnaire";
import { INTRO_QUESTIONNAIRE_FIN } from "@/lib/questionnaire-fin";
import { chargerQuestionsFin } from "@/lib/questionnaire-serveur";
import { EditeurQuestion, InterrupteurQuestionnaire, TexteAccueil } from "../questionnaire/editeur";

export const metadata: Metadata = { title: "Questionnaire de fin de coaching" };

/** Réglages : les questions du questionnaire de fin de coaching (mêmes outils que le questionnaire d'arrivée). */
export default async function PageQuestionnaireFinCoach() {
  const { supabase } = await exigerCoach();
  const [questions, { error }, { data: reglage }] = await Promise.all([
    chargerQuestionsFin(supabase, true),
    supabase.from("questions_fin").select("id").limit(1),
    supabase.from("reglages").select("questionnaire_fin_actif, questionnaire_fin_intro").maybeSingle<{ questionnaire_fin_actif: boolean; questionnaire_fin_intro: string | null }>(),
  ]);
  const ordreSuivant = (questions.at(-1)?.ordre ?? 0) + 10;
  return (
    <div className="flex max-w-4xl flex-col gap-6">
      <Link href="/coach/reglages#questionnaire-fin" className="inline-flex items-center gap-1 text-[14px] text-texte-2">
        <IconeRetour className="size-4" /> Réglages
      </Link>
      <div>
        <h1 className="font-titre text-[34px] font-bold leading-tight">Questionnaire de fin de coaching</h1>
        <p className="text-[15px] text-texte-2">
          Proposé à tes clientes 10 jours avant leur date de fin (ou dès que leur suivi est terminé), jusqu’à la fermeture de leur accès. Il est
          facultatif : une carte sur leur accueil et dans leur bilan de fin les invite à le remplir. Tu lis leurs réponses sur leur fiche et dans{" "}
          <Link href="/coach/avis/questionnaires-fin" className="underline underline-offset-4">
            Avis → Questionnaires de fin
          </Link>
          .
        </p>
      </div>
      {error ? (
        <Message ton="info">Fais d’abord la mise à jour de la base : fichier 0057_questionnaire_fin.sql (voir le guide).</Message>
      ) : (
        <>
          <Carte className="flex flex-col gap-4">
            <InterrupteurQuestionnaire quel="fin" actif={reglage?.questionnaire_fin_actif ?? true} />
            <TexteAccueil quel="fin" texte={reglage?.questionnaire_fin_intro ?? INTRO_QUESTIONNAIRE_FIN} />
          </Carte>
          {parSection(questions).map(({ section, questions: liste }) => (
            <section key={section} className="flex flex-col gap-3">
              <h2 className="font-titre text-[22px] font-bold">{section || "Sans section"}</h2>
              {liste.map((q) => (
                <Carte key={q.id} className={q.actif ? "" : "opacity-70"}>
                  <EditeurQuestion quel="fin" question={q} />
                </Carte>
              ))}
            </section>
          ))}
          <Carte className="flex flex-col gap-3 border-2 border-caramel/40">
            <h2 className="font-titre text-xl font-bold">Ajouter une question</h2>
            <EditeurQuestion quel="fin" ordreSuivant={ordreSuivant} />
          </Carte>
        </>
      )}
    </div>
  );
}
