import { describe, expect, it } from "vitest";
import { bilanAPreparer, finDuMois, lireObjectif, moisPrecedent, motDuBilan, nomMois, objectifsSuggeres, statsDuMois, tendance, texteNotificationBilan, valeurLisible, type StatsMois } from "./bilan-mois";

const vide: StatsMois = { joursRemplis: 0, energie: null, sommeil: null, pas: null, eau: null, seances: 0, defis: 0 };

describe("bilan du mois : dates", () => {
  it("prépare le bilan du mois dernier pendant les 7 premiers jours", () => {
    expect(bilanAPreparer("2031-02-01")).toBe("2031-01-01");
    expect(bilanAPreparer("2031-02-07")).toBe("2031-01-01");
    expect(bilanAPreparer("2031-02-08")).toBeNull();
    expect(bilanAPreparer("2031-01-03")).toBe("2030-12-01");
    expect(moisPrecedent("2031-03-15")).toBe("2031-02-01");
    expect(finDuMois("2031-02-01")).toBe("2031-02-28");
    expect(nomMois("2031-11-01")).toBe("novembre");
  });
});

describe("bilan du mois : statistiques", () => {
  it("moyennes du journal, séances et défis du mois seulement", () => {
    const s = statsDuMois("2031-01-01", {
      journal: [
        { jour: "2030-12-31", energie: 1, sommeil: 4, pas: 100, hydratation: 0.5 },
        { jour: "2031-01-02", energie: 4, sommeil: 7, pas: 8000, hydratation: 1.5 },
        { jour: "2031-01-03", energie: 3, sommeil: 8, pas: null, hydratation: 2 },
      ],
      seances: ["2031-01-02", "2031-01-10", "2031-02-01"],
      defisReussis: ["2031-01-31"],
    });
    expect(s).toEqual({ joursRemplis: 2, energie: 3.5, sommeil: 7.5, pas: 8000, eau: 1.75, seances: 2, defis: 1 });
  });
  it("tendances avec un seuil (pas de « baisse » pour trois fois rien)", () => {
    expect(tendance("pas", 7400, 7000)).toBe("stable");
    expect(tendance("pas", 8000, 7000)).toBe("hausse");
    expect(tendance("sommeil", 6.5, 7)).toBe("baisse");
    expect(tendance("energie", 3, null)).toBeNull();
    expect(valeurLisible("sommeil", 7.5)).toBe("7 h 30");
    expect(valeurLisible("energie", 3.46)).toBe("3,5 / 5");
  });
});

describe("bilan du mois : le mot et l'objectif", () => {
  it("met en avant ce qui progresse, sans chiffres", () => {
    const mot = motDuBilan({ actuel: { ...vide, joursRemplis: 20, seances: 6, sommeil: 7.5, defis: 2 }, precedent: { ...vide, joursRemplis: 19, seances: 3, sommeil: 6.8 }, objectifPrecedent: null }, "Léa");
    expect(mot).toBe("Léa, quel beau mois ! Tu as bougé plus que le mois dernier, tes nuits s’allongent et tu as relevé plusieurs défis. Je suis fière de toi : garde ce cap, tu es sur le bon chemin 💪");
    expect(mot).not.toMatch(/\d/);
  });
  it("bienveillant quand le mois est plus calme ou plus chargé", () => {
    expect(motDuBilan({ actuel: vide, precedent: vide, objectifPrecedent: null }, "Léa")).toMatch(/^Léa, ce mois-ci a été plus calme/);
    expect(motDuBilan({ actuel: { ...vide, joursRemplis: 5, seances: 1, sommeil: 6 }, precedent: { ...vide, joursRemplis: 15, seances: 4, sommeil: 7 }, objectifPrecedent: null }, "")).toMatch(
      /^Ce mois-ci a été un peu plus chargé.*Pas de culpabilité/,
    );
  });
  it("idées d'objectif selon ce qui peut le plus aider", () => {
    expect(objectifsSuggeres({ ...vide, sommeil: 6, seances: 1 })).toEqual([
      "Me coucher à heure fixe au moins 5 soirs par semaine",
      "Faire 2 séances express par semaine",
      "Marcher 20 minutes au moins 3 fois par semaine",
    ]);
    expect(objectifsSuggeres({ joursRemplis: 28, energie: 4, sommeil: 8, pas: 9000, eau: 2, seances: 10, defis: 1 })).toEqual(["Cuisiner au moins une recette du menu de la semaine", "Participer au défi du mois"]);
    expect(lireObjectif("  Marcher   plus ")).toEqual({ objectif: "Marcher plus" });
    expect(lireObjectif(" a ").erreur).toBeDefined();
    expect(texteNotificationBilan("2031-11-01")).toBe("Ton bilan de novembre est prêt : viens voir ton mois et choisir ton objectif 💛");
  });
});
