/**
 * Questionnaire de fin de coaching (logique pure, testée) : quand le proposer,
 * et la synthèse des réponses pour la coach (combien de fois chaque choix a été coché).
 * Même règle d'ouverture que la base (fonction questionnaire_fin_ouvert, migration 0057).
 */
import { joursEntre } from "./bilan";
import type { QuestionArrivee, ReponseArrivee, TypeQuestion } from "./questionnaire";

/** Proposé 10 jours avant la date de fin, ou dès que le suivi est « terminé ». */
export const JOURS_AVANT_FIN = 10;

/** Types de réponse proposés dans l'éditeur du questionnaire de fin. */
export const TYPES_QUESTION_FIN: TypeQuestion[] = ["texte", "texte_long", "choix", "choix_multiple"];

export function questionnaireFinOuvert(f: { statut: string; date_fin: string | null }, aujourdhui: string): boolean {
  if (f.statut === "terminee") return true;
  return f.statut === "active" && Boolean(f.date_fin) && joursEntre(aujourdhui, f.date_fin!) <= JOURS_AVANT_FIN;
}

export type SyntheseQuestion = { question: string; total: number; choix: { libelle: string; nombre: number }[] };

/**
 * Pour chaque question à choix, combien de clientes ont coché chaque réponse (dans l'ordre des options,
 * puis les anciennes réponses qui ne sont plus proposées). Les questions sont reliées par leur libellé.
 */
export function syntheseChoix(questions: Pick<QuestionArrivee, "libelle" | "type" | "options">[], envois: ReponseArrivee[][]): SyntheseQuestion[] {
  return questions
    .filter((q) => q.type === "choix" || q.type === "choix_multiple")
    .map((q) => {
      const compte = new Map<string, number>(q.options.map((o) => [o, 0]));
      let total = 0;
      for (const reponses of envois) {
        const r = reponses.find((x) => x.question === q.libelle);
        if (!r) continue;
        const valeurs = (Array.isArray(r.reponse) ? r.reponse : [r.reponse]).filter(Boolean);
        if (!valeurs.length) continue;
        total++;
        for (const v of valeurs) compte.set(v, (compte.get(v) ?? 0) + 1);
      }
      return { question: q.libelle, total, choix: [...compte].map(([libelle, nombre]) => ({ libelle, nombre })) };
    })
    .filter((s) => s.total > 0);
}

/** Texte d'accueil par défaut (la coach le change dans Réglages). */
export const INTRO_QUESTIONNAIRE_FIN =
  "Notre accompagnement touche à sa fin, et j’aimerais beaucoup savoir comment tu l’as vécu. Ce questionnaire est facultatif et prend environ 3 minutes. Tes réponses m’aideraient énormément à améliorer mon coaching : sois honnête, même sur ce qui t’a moins plu. Il n’y a pas de bonne ou de mauvaise réponse 💛";
