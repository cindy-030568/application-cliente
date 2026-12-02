/**
 * « Remplir plusieurs jours » : le journal en tableau (un jour par ligne, une mesure par colonne),
 * comme dans un tableur. Pratique pour recopier d'un coup les chiffres de sa montre.
 * Logique pure, testée.
 */
import { ajouterJours } from "./bilan";
import { lireHeures, lireNombre } from "./journal";

/** Nombre de jours dans le tableau. */
export const JOURS_TABLEAU = 14;

export type CleColonne = "poids" | "tour_taille" | "sommeil" | "hydratation" | "pas" | "trainings" | "stress" | "digestion" | "energie";

export type Colonne = {
  cle: CleColonne;
  titre: string;
  court: string;
  unite?: string;
  exemple: string;
  /** Clavier proposé sur téléphone. */
  clavier: "decimal" | "numeric" | "text";
  min: number;
  max: number;
  /** Nombre entier (pas, notes). */
  entier?: boolean;
};

const TOUTES: Record<CleColonne, Colonne> = {
  poids: { cle: "poids", titre: "Poids", court: "Poids", unite: "kg", exemple: "61,4", clavier: "decimal", min: 20, max: 400 },
  tour_taille: { cle: "tour_taille", titre: "Tour de taille", court: "Taille", unite: "cm", exemple: "77", clavier: "decimal", min: 20, max: 300 },
  sommeil: { cle: "sommeil", titre: "Sommeil", court: "Sommeil", unite: "h", exemple: "7h30", clavier: "text", min: 0, max: 24 },
  hydratation: { cle: "hydratation", titre: "Hydratation", court: "Eau", unite: "L", exemple: "1,8", clavier: "decimal", min: 0, max: 15 },
  pas: { cle: "pas", titre: "Pas", court: "Pas", exemple: "8500", clavier: "numeric", min: 0, max: 150000, entier: true },
  trainings: { cle: "trainings", titre: "Trainings (0 à 5)", court: "Trainings", exemple: "1", clavier: "numeric", min: 0, max: 5, entier: true },
  stress: { cle: "stress", titre: "Stress (1 à 5)", court: "Stress", unite: "/5", exemple: "2", clavier: "numeric", min: 1, max: 5, entier: true },
  digestion: { cle: "digestion", titre: "Digestion (1 à 5)", court: "Digestion", unite: "/5", exemple: "4", clavier: "numeric", min: 1, max: 5, entier: true },
  energie: { cle: "energie", titre: "Énergie (1 à 5)", court: "Énergie", unite: "/5", exemple: "4", clavier: "numeric", min: 1, max: 5, entier: true },
};

/** Colonnes proposées : celles de son journal (coachée ou abonnée), sans le poids en mode sans chiffres. */
export function colonnesJournal(o: { simple: boolean; sansChiffres: boolean }): Colonne[] {
  const cles: CleColonne[] = o.simple
    ? ["pas", "sommeil", "hydratation", "energie", "stress", "digestion", "poids"]
    : ["pas", "sommeil", "hydratation", "trainings", "stress", "digestion", "poids", "tour_taille"];
  return cles.filter((c) => !(o.sansChiffres && (c === "poids" || c === "tour_taille"))).map((c) => TOUTES[c]);
}

export const estCleColonne = (c: unknown): c is CleColonne => typeof c === "string" && c in TOUTES;

/** Lit une case : vide → null (effacée), sinon un nombre valide, sinon une erreur. */
export function lireCase(cle: CleColonne, brut: string): { valeur: number | null } | { erreur: string } {
  const col = TOUTES[cle];
  const t = brut.trim();
  if (!t) return { valeur: null };
  // Pas : « 8.500 » ou « 8 500 » (séparateur de milliers, comme dans les applis de montre) = 8500.
  const nombre = cle === "pas" && /^\d{1,3}([.\s\u202f\u00a0]\d{3})+$/.test(t) ? t.replace(/[.\s\u202f\u00a0]/g, "") : t;
  const v = cle === "sommeil" ? lireHeures(t) : lireNombre(nombre);
  if (v === null || Number.isNaN(v) || v < col.min || v > col.max || (col.entier && cle !== "pas" && !Number.isInteger(v))) {
    return { erreur: `${col.court} : « ${t} » n’est pas valide (entre ${col.min} et ${col.max}${col.unite && !col.unite.startsWith("/") ? ` ${col.unite}` : ""}).` };
  }
  return { valeur: cle === "pas" ? Math.round(v) : Math.round(v * 100) / 100 };
}

/** Affichage d'une valeur enregistrée dans une case (7.5 h → « 7h30 », 1.8 → « 1,8 »). */
export function afficherCase(cle: CleColonne, v: number | null | undefined): string {
  if (v === null || v === undefined) return "";
  if (cle === "sommeil") {
    const h = Math.floor(v);
    const m = Math.round((v - h) * 60);
    return m ? `${h}h${String(m).padStart(2, "0")}` : `${h}h`;
  }
  return String(v).replace(".", ",");
}

/** Les jours du tableau : les `nb` derniers jours (aujourd'hui inclus), sans remonter avant le début, du plus ancien au plus récent. */
export function joursDuTableau(aujourdhui: string, debut: string | null, nb = JOURS_TABLEAU): string[] {
  const jours: string[] = [];
  for (let i = nb - 1; i >= 0; i--) {
    const j = ajouterJours(aujourdhui, -i);
    if (!debut || j >= debut) jours.push(j);
  }
  return jours;
}

export type Modification = { jour: string; cle: CleColonne; brut: string };

/**
 * Regroupe les cases modifiées par jour, après vérification.
 * Renvoie les lignes à enregistrer (seulement les colonnes changées) ou la première erreur.
 */
export function regrouperModifications(
  modifs: Modification[],
  joursPermis: string[],
  colonnesPermises: CleColonne[],
): { lignes: { jour: string; valeurs: Partial<Record<CleColonne, number | null>> }[] } | { erreur: string } {
  const permis = new Set(joursPermis);
  const cols = new Set(colonnesPermises);
  const parJour = new Map<string, Partial<Record<CleColonne, number | null>>>();
  for (const m of modifs) {
    if (!permis.has(m.jour) || !cols.has(m.cle)) return { erreur: "Une des cases n’est pas valide. Recharge la page et réessaie." };
    const lu = lireCase(m.cle, String(m.brut ?? ""));
    if ("erreur" in lu) return { erreur: `${lu.erreur} (${m.jour.slice(8, 10)}/${m.jour.slice(5, 7)})` };
    parJour.set(m.jour, { ...(parJour.get(m.jour) ?? {}), [m.cle]: lu.valeur });
  }
  return { lignes: [...parJour.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([jour, valeurs]) => ({ jour, valeurs })) };
}
