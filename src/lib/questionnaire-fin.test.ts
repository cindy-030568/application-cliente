import { describe, expect, it } from "vitest";
import { questionnaireFinOuvert, syntheseChoix } from "./questionnaire-fin";

describe("questionnaireFinOuvert", () => {
  it("s'ouvre 10 jours avant la fin, ou dès que le suivi est terminé", () => {
    expect(questionnaireFinOuvert({ statut: "active", date_fin: "2027-01-07" }, "2026-12-28")).toBe(true);
    expect(questionnaireFinOuvert({ statut: "active", date_fin: "2027-01-08" }, "2026-12-28")).toBe(false);
    expect(questionnaireFinOuvert({ statut: "active", date_fin: "2026-12-20" }, "2026-12-28")).toBe(true);
    expect(questionnaireFinOuvert({ statut: "active", date_fin: null }, "2026-12-28")).toBe(false);
    expect(questionnaireFinOuvert({ statut: "terminee", date_fin: null }, "2026-12-28")).toBe(true);
    expect(questionnaireFinOuvert({ statut: "fermee", date_fin: "2026-12-30" }, "2026-12-28")).toBe(false);
  });
});

describe("syntheseChoix", () => {
  it("compte les réponses de chaque question à choix", () => {
    const questions = [
      { libelle: "Tu m’as trouvée…", type: "choix" as const, options: ["Trop présente", "Juste comme il faut", "Pas assez présente"] },
      { libelle: "Ce que tu as le plus aimé", type: "choix_multiple" as const, options: ["Les recettes", "Le journal"] },
      { libelle: "Un dernier mot ?", type: "texte_long" as const, options: [] },
    ];
    const envois = [
      [
        { question: "Tu m’as trouvée…", reponse: "Juste comme il faut" },
        { question: "Ce que tu as le plus aimé", reponse: ["Les recettes", "Le journal"] },
      ],
      [{ question: "Tu m’as trouvée…", reponse: "Juste comme il faut" }],
      [{ question: "Tu m’as trouvée…", reponse: "Ancienne réponse" }, { question: "Un dernier mot ?", reponse: "Merci" }],
    ];
    expect(syntheseChoix(questions, envois)).toEqual([
      {
        question: "Tu m’as trouvée…",
        total: 3,
        choix: [
          { libelle: "Trop présente", nombre: 0 },
          { libelle: "Juste comme il faut", nombre: 2 },
          { libelle: "Pas assez présente", nombre: 0 },
          { libelle: "Ancienne réponse", nombre: 1 },
        ],
      },
      { question: "Ce que tu as le plus aimé", total: 1, choix: [{ libelle: "Les recettes", nombre: 1 }, { libelle: "Le journal", nombre: 1 }] },
    ]);
  });
});
