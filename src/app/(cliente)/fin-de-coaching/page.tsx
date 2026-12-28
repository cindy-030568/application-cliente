import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { IconeRetour } from "@/components/icones";
import { Carte, LienBouton } from "@/components/ui";
import { exigerCliente } from "@/lib/auth";
import { lireSuiviSport } from "@/lib/paiements-serveur";
import { questionsPourCliente, type ReponseArrivee } from "@/lib/questionnaire";
import { INTRO_QUESTIONNAIRE_FIN } from "@/lib/questionnaire-fin";
import { chargerQuestionsFin } from "@/lib/questionnaire-serveur";
import { FormulaireQuestionnaireFin } from "./formulaire";

export const metadata: Metadata = { title: "Ton avis sur notre accompagnement" };

/** Questionnaire de fin de coaching : facultatif, une fois, 10 jours avant la fin (ou suivi terminé). */
export default async function PageQuestionnaireFin() {
  const { supabase, profil } = await exigerCliente();
  const { data: ouvert, error } = await supabase.rpc("questionnaire_fin_ouvert");
  if (error || ouvert !== true) redirect("/");
  const [{ data: deja }, questions, sport, { data: reglage }] = await Promise.all([
    supabase.from("reponses_fin").select("reponses, envoye_le").eq("cliente_id", profil.id).maybeSingle<{ reponses: ReponseArrivee[]; envoye_le: string }>(),
    chargerQuestionsFin(supabase),
    lireSuiviSport(supabase, profil.id),
    supabase.from("reglages").select("questionnaire_fin_intro").maybeSingle<{ questionnaire_fin_intro: string | null }>(),
  ]);
  const intro = reglage?.questionnaire_fin_intro?.trim() || INTRO_QUESTIONNAIRE_FIN;
  return (
    <div className="pt-encoche flex flex-col gap-5 px-5 pb-8">
      <Link href="/" className="inline-flex items-center gap-1 text-[15px] text-texte-2">
        <IconeRetour className="size-5" /> Accueil
      </Link>
      {deja ? (
        <>
          <Carte className="flex flex-col gap-3 bg-accent-pale/60">
            <h1 className="font-titre text-[28px] font-bold leading-tight">Merci {profil.prenom} 💛</h1>
            <p className="text-[15.5px] leading-relaxed">
              J’ai bien reçu tes réponses. Merci d’avoir pris ce temps pour moi : je vais les lire avec beaucoup d’attention, elles m’aident vraiment à
              faire grandir mon accompagnement.
            </p>
          </Carte>
          <Link href="/avis?de=fin" className="flex items-center gap-4 rounded-carte bg-blanc-casse p-4 shadow-douce">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-accent-pale text-xl" aria-hidden>
              💌
            </span>
            <span className="flex flex-1 flex-col">
              <span className="font-medium">Envie de laisser un témoignage ?</span>
              <span className="text-[14px] text-texte-2">Quelques mots que d’autres pourront lire, publiés seulement si tu le souhaites.</span>
            </span>
          </Link>
          <details className="rounded-carte bg-blanc-casse p-4 shadow-douce">
            <summary className="cursor-pointer font-medium">Relire mes réponses</summary>
            <dl className="mt-3 flex flex-col gap-3 text-[14.5px]">
              {deja.reponses.map((r, i) => (
                <div key={i}>
                  <dt className="text-[13.5px] text-texte-2">{r.question}</dt>
                  <dd className="whitespace-pre-line">{Array.isArray(r.reponse) ? r.reponse.join(" · ") : r.reponse}</dd>
                </div>
              ))}
            </dl>
          </details>
          <LienBouton href="/" variante="contour" className="w-fit">
            Retour à l’accueil
          </LienBouton>
        </>
      ) : (
        <>
          <div className="flex flex-col gap-2">
            <h1 className="font-titre text-[30px] font-bold leading-tight">Ton avis sur notre accompagnement</h1>
            <p className="whitespace-pre-line text-[15.5px] leading-relaxed text-texte-2">{intro}</p>
            <p className="text-[13.5px] text-texte-2">Je lirai tes réponses avec ton prénom, pour pouvoir revenir vers toi si besoin.</p>
          </div>
          <FormulaireQuestionnaireFin questions={questionsPourCliente(questions, sport !== false)} />
        </>
      )}
    </div>
  );
}
