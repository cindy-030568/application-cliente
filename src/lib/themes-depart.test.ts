import { describe, expect, it } from "vitest";
import { THEMES_DEPART, themePourMois } from "./themes-depart";

describe("thèmes du mois automatiques", () => {
  it("un thème différent pour chaque mois, avec un objectif par semaine", () => {
    const themes = Object.values(THEMES_DEPART);
    expect(themes).toHaveLength(12);
    expect(new Set(themes.map((t) => t.titre)).size).toBe(12);
    for (const t of themes) {
      expect(t.actions).toHaveLength(4);
      expect(t.titre.length).toBeLessThanOrEqual(100);
      expect(t.intro.length).toBeLessThanOrEqual(4000);
      for (const a of t.actions) expect(a.length).toBeLessThanOrEqual(200);
    }
  });

  it("jamais de calcul de calories ni d'objectif de poids", () => {
    const texte = JSON.stringify(THEMES_DEPART).toLowerCase();
    expect(texte).not.toMatch(/calorie|kcal|maigrir|perdre du poids|kilos?\b/);
  });

  it("le thème suit le mois", () => {
    expect(themePourMois("2031-02-01").titre).toBe("Le sommeil, ton meilleur allié");
    expect(themePourMois("2031-12-01").titre).toBe("Des fêtes sereines");
  });
});
