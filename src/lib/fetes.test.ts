import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { DEFI_FETES, RECETTES_FETES, SEANCES_FETES, motDuJourFetes, saisonFetes } from "./fetes";

describe("saisonFetes", () => {
  it("du 20 décembre au 2 janvier, chaque année", () => {
    expect(saisonFetes("2026-12-19")).toBeNull();
    expect(saisonFetes("2026-12-20")).toBe(2026);
    expect(saisonFetes("2026-12-31")).toBe(2026);
    expect(saisonFetes("2027-01-01")).toBe(2026);
    expect(saisonFetes("2027-01-02")).toBe(2026);
    expect(saisonFetes("2027-01-03")).toBeNull();
    expect(saisonFetes("2027-07-14")).toBeNull();
    expect(saisonFetes("2030-12-20")).toBe(2030);
  });
});

describe("motDuJourFetes", () => {
  it("compte les jours avant le réveillon, puis suit les fêtes", () => {
    expect(motDuJourFetes("2026-12-20")).toBe("Plus que 4 jours avant le réveillon de Noël 🎄");
    expect(motDuJourFetes("2026-12-23")).toBe("Plus que 1 jour avant le réveillon de Noël 🎄");
    expect(motDuJourFetes("2026-12-24")).toMatch(/réveillon/);
    expect(motDuJourFetes("2026-12-25")).toBe("Joyeux Noël 🎁");
    expect(motDuJourFetes("2026-12-28")).toMatch(/Entre les fêtes/);
    expect(motDuJourFetes("2026-12-31")).toBe("Bon réveillon ✨");
    expect(motDuJourFetes("2027-01-01")).toMatch(/année/);
  });
});

describe("contenu des fêtes", () => {
  it("les recettes et séances conseillées existent bien dans les fichiers de départ", () => {
    const recettes = JSON.parse(readFileSync(join(__dirname, "../../data/recettes-depart.json"), "utf8")).recettes.map((r: { titre: string }) => r.titre);
    for (const titre of RECETTES_FETES.flatMap((m) => m.titres)) expect(recettes).toContain(titre);
    const seances = JSON.parse(readFileSync(join(__dirname, "../../data/seances-express-depart.json"), "utf8")).seances.map((s: { titre: string }) => s.titre);
    for (const titre of SEANCES_FETES) expect(seances).toContain(titre);
  });
  it("le mini-défi a des cases uniques, sans aucun chiffre de poids", () => {
    expect(new Set(DEFI_FETES.map((d) => d.id)).size).toBe(DEFI_FETES.length);
    for (const d of DEFI_FETES) expect(d.texte).not.toMatch(/kg|poids|calorie/i);
  });
});

describe("sélections festives", () => {
  it("ne garde que ce que la cliente peut ouvrir, sans groupe vide", async () => {
    const { choisirRecettesFetes, choisirSeancesFetes, saisonAffichee } = await import("./fetes");
    const g = choisirRecettesFetes([
      { id: "1", titre: "Mug cake chocolat" },
      { id: "2", titre: "Pomme au four, skyr & noix" },
      { id: "3", titre: "Autre chose" },
    ]);
    expect(g).toEqual([{ moment: "Pour le dessert", recettes: [{ id: "2", titre: "Pomme au four, skyr & noix" }, { id: "1", titre: "Mug cake chocolat" }] }]);
    expect(choisirSeancesFetes([{ titre: "Circuit chambre d'hôtel" }, { titre: "Marche active dans le salon" }]).map((s) => s.titre)).toEqual([
      "Marche active dans le salon",
      "Circuit chambre d'hôtel",
    ]);
    expect(saisonAffichee("2027-06-01", false)).toBeNull();
    expect(saisonAffichee("2027-06-01", true)).toBe(2027);
  });
});
