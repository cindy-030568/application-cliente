import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { etapesSeance } from "./seance-guidee";
import { DUREES_EXPRESS, accesExpress, extraireSeance, filtrerExpress, lireContenuExpress, lireFiltres, lireListe, lireSeancesDepart } from "./seances-express";

const seance = { nom: "Cardio salon", duree: "10 min", blocs: [{ titre: "Tabata", format: "Tabata", exercices: [{ nom: "Jumping jacks" }, { nom: "Squats" }] }] };

describe("séances express", () => {
  it("lit une séance seule collée depuis Claude", () => {
    const r = extraireSeance("Voici ta séance :\n```json\n" + JSON.stringify(seance) + "\n```");
    expect(r.seance?.nom).toBe("Cardio salon");
    expect(r.seance?.blocs[0].exercices.map((e) => e.nom)).toEqual(["Jumping jacks", "Squats"]);
  });

  it("accepte aussi un programme (première séance) et refuse un texte sans séance", () => {
    expect(extraireSeance(JSON.stringify({ titre: "P", seances: [seance] })).seance?.nom).toBe("Cardio salon");
    expect(extraireSeance("bonjour").erreur).toBeTruthy();
    expect(extraireSeance(JSON.stringify({ nom: "Vide", blocs: [] })).erreur).toMatch(/aucun bloc/);
  });

  it("accès : en cours de suivi, et à vie après le suivi", () => {
    expect(accesExpress({ statut: "active" })).toBe(true);
    // Accès à vie après le suivi (0044).
    expect(accesExpress({ statut: "terminee" })).toBe(true);
    expect(accesExpress({ statut: "fermee" })).toBe(false);
  });

  it("filtres : durée, type, matériel, favoris", () => {
    const l = [
      { id: "a", duree_minutes: 10, materiel: [], type: "Cardio" },
      { id: "b", duree_minutes: 20, materiel: ["Tapis"], type: "Mobilité" },
      { id: "c", duree_minutes: 10, materiel: ["Haltères", "Tapis"], type: "Renfo" },
    ];
    const ids = (f: Parameters<typeof lireFiltres>[0], fav = new Set<string>()) => filtrerExpress(l, lireFiltres(f), fav).map((x) => x.id);
    expect(ids({ duree: "10" })).toEqual(["a", "c"]);
    expect(ids({ duree: "45" })).toEqual(["a", "b", "c"]);
    expect(ids({ materiel: "Aucun" })).toEqual(["a"]);
    expect(ids({ materiel: "Tapis" })).toEqual(["a", "b", "c"]);
    expect(ids({ materiel: "Haltères", type: "Renfo" })).toEqual(["c"]);
    expect(ids({ favoris: "1" }, new Set(["b"]))).toEqual(["b"]);
  });

  it("listes de Réglages : une valeur par ligne, sans doublon", () => {
    expect(lireListe("Tapis\n\n  Élastique \ntapis\nHaltères")).toEqual(["Tapis", "Élastique", "Haltères"]);
  });
});

describe("séances express de départ (migration 0041)", () => {
  const sql = readFileSync(join(process.cwd(), "supabase/migrations/0041_seances_express_depart.sql"), "utf8");
  const lignes = [...sql.matchAll(/\(\s*'((?:[^']|'')+)',\s*'(?:[^']|'')*',\s*(\d+),[^$]*\$seance\$([\s\S]*?)\$seance\$/g)];

  it("contient une bibliothèque variée", () => {
    expect(lignes.length).toBeGreaterThanOrEqual(15);
    const durees = new Set(lignes.map((l) => Number(l[2])));
    expect([...durees].sort((a, b) => a - b)).toEqual([...DUREES_EXPRESS]);
    for (const type of ["Renfo", "Cardio", "Mobilité", "Étirements", "Marche à la maison", "Gainage"]) {
      expect(sql).toContain(`'${type}'`);
    }
  });

  it("chaque séance se lit et se joue en mode guidé", () => {
    for (const [, titre, , json] of lignes) {
      const seance = lireContenuExpress(JSON.parse(json), titre.replace(/''/g, "'"));
      expect(seance, titre).not.toBeNull();
      const etapes = etapesSeance(seance!);
      expect(etapes.some((e) => e.type === "serie" || e.type === "chrono"), titre).toBe(true);
    }
  });

  it("toutes en brouillon : rien n'est publié sans relecture", () => {
    expect(sql).toMatch(/v\.contenu, false, 'toutes'/);
    expect(sql).toContain("where not exists");
  });
});

describe("séances express de départ", () => {
  it("les 20 séances du fichier sont valides, uniques et jouables en mode guidé", () => {
    const fichier = JSON.parse(readFileSync(join(__dirname, "../../data/seances-express-depart.json"), "utf8"));
    const seances = lireSeancesDepart(fichier);
    expect(seances).toHaveLength(20);
    expect(new Set(seances.map((s) => s.titre)).size).toBe(20);
    for (const s of seances) {
      expect(s.contenu.blocs.length).toBeGreaterThan(0);
      expect(etapesSeance(s.contenu).length).toBeGreaterThan(0);
      // Matériel et types : ceux des listes par défaut de Réglages, pour que les filtres les trouvent.
      for (const m of s.materiel) expect(["Tapis", "Élastique", "Haltères", "Kettlebell", "Chaise ou banc", "Corde à sauter"]).toContain(m);
      expect(["Renfo", "Cardio", "Mobilité", "Étirements", "Marche à la maison", "Gainage"]).toContain(s.type);
    }
  });
  it("écarte une séance sans exercice, en double ou à une durée inconnue", () => {
    const ok = { titre: "A", duree_minutes: 10, type: "Renfo", niveau: "tous", contenu: { blocs: [{ titre: null, format: "1 tour", exercices: [{ nom: "Squats", repetitions: "10" }] }] } };
    expect(lireSeancesDepart({ seances: [ok, ok] })).toHaveLength(1);
    expect(lireSeancesDepart({ seances: [{ ...ok, duree_minutes: 12 }] })).toHaveLength(0);
    expect(lireSeancesDepart({ seances: [{ ...ok, contenu: { blocs: [] } }] })).toHaveLength(0);
    expect(lireSeancesDepart(null)).toEqual([]);
  });
});

describe("messageAjoutDepart", () => {
  it("accorde le nombre et dit où en sont les séances", async () => {
    const { messageAjoutDepart } = await import("./seances-express");
    expect(messageAjoutDepart(20, false)).toBe("20 séances ajoutées ✓ Elles sont déjà visibles par tes clientes.");
    expect(messageAjoutDepart(1, true)).toMatch(/^1 séance ajoutée ✓ Elles sont en brouillon/);
  });
});
