import { describe, expect, it } from "vitest";
import { afficherCase, colonnesJournal, joursDuTableau, lireCase, regrouperModifications } from "./journal-colonnes";

describe("colonnesJournal", () => {
  it("coachée : pas, sommeil, eau, trainings, stress, digestion, poids, taille", () => {
    expect(colonnesJournal({ simple: false, sansChiffres: false }).map((c) => c.cle)).toEqual(["pas", "sommeil", "hydratation", "trainings", "stress", "digestion", "poids", "tour_taille"]);
  });
  it("mode sans chiffres : ni poids ni tour de taille", () => {
    expect(colonnesJournal({ simple: false, sansChiffres: true }).map((c) => c.cle)).not.toContain("poids");
    expect(colonnesJournal({ simple: true, sansChiffres: true }).map((c) => c.cle)).toEqual(["pas", "sommeil", "hydratation", "energie", "stress", "digestion"]);
  });
});

describe("lireCase", () => {
  it("lit les écritures courantes", () => {
    expect(lireCase("pas", "8500")).toEqual({ valeur: 8500 });
    expect(lireCase("pas", "8 500")).toEqual({ valeur: 8500 });
    expect(lireCase("pas", "8.500")).toEqual({ valeur: 8500 });
    expect(lireCase("sommeil", "7h30")).toEqual({ valeur: 7.5 });
    expect(lireCase("sommeil", "8,5")).toEqual({ valeur: 8.5 });
    expect(lireCase("hydratation", "1,8")).toEqual({ valeur: 1.8 });
    expect(lireCase("poids", " 61,4 ")).toEqual({ valeur: 61.4 });
    expect(lireCase("stress", "")).toEqual({ valeur: null });
  });
  it("refuse ce qui n'a pas de sens", () => {
    expect(lireCase("stress", "7")).toHaveProperty("erreur");
    expect(lireCase("stress", "2,5")).toHaveProperty("erreur");
    expect(lireCase("sommeil", "30")).toHaveProperty("erreur");
    expect(lireCase("pas", "beaucoup")).toHaveProperty("erreur");
  });
});

describe("afficherCase", () => {
  it("affiche comme on l'écrit", () => {
    expect(afficherCase("sommeil", 7.5)).toBe("7h30");
    expect(afficherCase("sommeil", 8)).toBe("8h");
    expect(afficherCase("hydratation", 1.8)).toBe("1,8");
    expect(afficherCase("pas", null)).toBe("");
  });
});

describe("joursDuTableau", () => {
  it("14 derniers jours, du plus ancien à aujourd'hui", () => {
    const j = joursDuTableau("2026-12-02", null);
    expect(j).toHaveLength(14);
    expect(j[0]).toBe("2026-11-19");
    expect(j.at(-1)).toBe("2026-12-02");
  });
  it("ne remonte pas avant le début du suivi", () => {
    expect(joursDuTableau("2026-12-02", "2026-11-30")).toEqual(["2026-11-30", "2026-12-01", "2026-12-02"]);
  });
});

describe("regrouperModifications", () => {
  const jours = ["2026-12-01", "2026-12-02"];
  it("regroupe par jour, seulement les colonnes changées", () => {
    expect(
      regrouperModifications(
        [
          { jour: "2026-12-02", cle: "pas", brut: "4300" },
          { jour: "2026-12-01", cle: "pas", brut: "5 004" },
          { jour: "2026-12-02", cle: "sommeil", brut: "8h" },
          { jour: "2026-12-01", cle: "stress", brut: "" },
        ],
        jours,
        ["pas", "sommeil", "stress"],
      ),
    ).toEqual({
      lignes: [
        { jour: "2026-12-01", valeurs: { pas: 5004, stress: null } },
        { jour: "2026-12-02", valeurs: { pas: 4300, sommeil: 8 } },
      ],
    });
  });
  it("donne la case fautive, avec sa date", () => {
    const r = regrouperModifications([{ jour: "2026-12-01", cle: "stress", brut: "9" }], jours, ["stress"]);
    expect("erreur" in r && r.erreur).toMatch(/Stress.*01\/12/);
  });
  it("refuse un jour ou une colonne hors du tableau", () => {
    expect(regrouperModifications([{ jour: "2025-01-01", cle: "pas", brut: "1" }], jours, ["pas"])).toHaveProperty("erreur");
    expect(regrouperModifications([{ jour: "2026-12-01", cle: "poids", brut: "60" }], jours, ["pas"])).toHaveProperty("erreur");
  });
});
