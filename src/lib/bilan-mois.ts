/**
 * « Mon bilan du mois » (abonnées) : logique pure, testée.
 * Énergie, sommeil, pas, eau, journal, séances et défis du mois, comparés au mois d'avant,
 * un petit mot (jamais culpabilisant, sans chiffres) et des idées d'objectif pour le mois suivant.
 * Jamais le poids ni les mensurations.
 */
import { libelleMois } from "./lien-coach";
import { ajouterMois } from "./fidelite";
import { formaterHeures, formaterLitres, formaterPas } from "./recap-semaine";

/** La carte « Ton bilan est prêt » reste sur l'accueil les 7 premiers jours du mois. */
export const JOURS_CARTE_BILAN = 7;

export const moisPrecedent = (mois: string) => ajouterMois(`${mois.slice(0, 7)}-01`, -1);
export const moisSuivant = (mois: string) => ajouterMois(`${mois.slice(0, 7)}-01`, 1);
/** Dernier jour d'un mois (AAAA-MM-01 → AAAA-MM-JJ). */
export const finDuMois = (mois: string) => {
  const d = new Date(`${moisSuivant(mois)}T12:00:00Z`);
  d.setUTCDate(0);
  return d.toISOString().slice(0, 10);
};
/** « novembre » (sans l'année) */
export const nomMois = (mois: string) => libelleMois(mois).replace(/\s+\d{4}$/, "");

/** Le bilan à préparer aujourd'hui : celui du mois dernier, pendant les 7 premiers jours du mois. */
export function bilanAPreparer(aujourdhui: string): string | null {
  return Number(aujourdhui.slice(8, 10)) <= JOURS_CARTE_BILAN ? moisPrecedent(aujourdhui) : null;
}

export type JourJournal = { jour: string; energie: number | null; sommeil: number | null; pas: number | null; hydratation: number | null };

export type StatsMois = {
  joursRemplis: number;
  energie: number | null;
  sommeil: number | null;
  pas: number | null;
  eau: number | null;
  seances: number;
  defis: number;
};

export type DonneesBilanMois = { actuel: StatsMois; precedent: StatsMois; objectifPrecedent: string | null };

const moyenne = (xs: (number | null)[]) => {
  const v = xs.filter((x): x is number => x !== null && Number.isFinite(x));
  return v.length ? Math.round((v.reduce((a, b) => a + b, 0) / v.length) * 100) / 100 : null;
};

/** Statistiques d'un mois à partir du journal, des jours de séance et des jours de défi réussi. */
export function statsDuMois(mois: string, o: { journal: JourJournal[]; seances: string[]; defisReussis: string[] }): StatsMois {
  const debut = `${mois.slice(0, 7)}-01`;
  const fin = finDuMois(mois);
  const dans = (j: string) => j >= debut && j <= fin;
  const jours = o.journal.filter((j) => dans(j.jour));
  return {
    joursRemplis: new Set(jours.map((j) => j.jour)).size,
    energie: moyenne(jours.map((j) => j.energie)),
    sommeil: moyenne(jours.map((j) => j.sommeil)),
    pas: moyenne(jours.map((j) => j.pas)),
    eau: moyenne(jours.map((j) => j.hydratation)),
    seances: o.seances.filter(dans).length,
    defis: o.defisReussis.filter(dans).length,
  };
}

export type Tendance = "hausse" | "baisse" | "stable";
export type Mesure = "energie" | "sommeil" | "pas" | "eau" | "seances" | "joursRemplis" | "defis";

/** Écart à partir duquel on parle de hausse ou de baisse. */
const SEUILS: Record<Mesure, number> = { energie: 0.3, sommeil: 0.25, pas: 500, eau: 0.2, seances: 1, joursRemplis: 2, defis: 1 };

export function tendance(mesure: Mesure, actuel: number | null, precedent: number | null): Tendance | null {
  if (actuel === null || precedent === null) return null;
  const ecart = actuel - precedent;
  if (Math.abs(ecart) < SEUILS[mesure]) return "stable";
  return ecart > 0 ? "hausse" : "baisse";
}

export const LIGNES: { mesure: Mesure; emoji: string; titre: string }[] = [
  { mesure: "energie", emoji: "⚡", titre: "Énergie" },
  { mesure: "sommeil", emoji: "😴", titre: "Sommeil" },
  { mesure: "pas", emoji: "👟", titre: "Pas par jour" },
  { mesure: "eau", emoji: "💧", titre: "Eau par jour" },
  { mesure: "seances", emoji: "🏃‍♀️", titre: "Séances" },
  { mesure: "defis", emoji: "🎯", titre: "Défis réussis" },
  { mesure: "joursRemplis", emoji: "📔", titre: "Jours de journal" },
];

/** Valeur affichée (null : pas de donnée). */
export function valeurLisible(mesure: Mesure, v: number | null): string | null {
  if (v === null) return null;
  if (mesure === "energie") return `${v.toLocaleString("fr-FR", { maximumFractionDigits: 1 })} / 5`;
  if (mesure === "sommeil") return formaterHeures(v);
  if (mesure === "pas") return formaterPas(v);
  if (mesure === "eau") return formaterLitres(v);
  return String(v);
}

/** En mode sans chiffres : des mots à la place des nombres. */
export const MOTS_TENDANCE: Record<Tendance, string> = { hausse: "En hausse ↗", baisse: "Un peu en baisse ↘", stable: "Stable →" };

const HAUSSES: Partial<Record<Mesure, string>> = {
  seances: "tu as bougé plus que le mois dernier",
  energie: "ton énergie remonte",
  sommeil: "tes nuits s’allongent",
  pas: "tu marches davantage",
  eau: "tu bois plus régulièrement",
  joursRemplis: "tu as pris plus souvent le temps de remplir ton journal",
};

const listeFr = (xs: string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} et ${xs[xs.length - 1]}`);
const majuscule = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Le petit mot du bilan, avec ma voix : jamais de chiffres, jamais de culpabilité. */
export function motDuBilan(d: DonneesBilanMois, prenom: string): string {
  const p = prenom.trim();
  const a = d.actuel;
  const vide = a.joursRemplis === 0 && a.seances === 0 && a.defis === 0;
  if (vide) {
    return `${p ? `${p}, ce` : "Ce"} mois-ci a été plus calme dans l’appli, et ce n’est pas grave : la vie a parfois d’autres priorités. Le nouveau mois commence, on repart ensemble, un petit pas à la fois 💛`;
  }
  const ordre: Mesure[] = ["seances", "energie", "sommeil", "pas", "eau", "joursRemplis"];
  const hausses = ordre.filter((m) => tendance(m, a[m], d.precedent[m]) === "hausse").map((m) => HAUSSES[m]!);
  const baisses = ordre.filter((m) => tendance(m, a[m], d.precedent[m]) === "baisse").length;
  const defi = a.defis > 0 ? (a.defis > 1 ? "tu as relevé plusieurs défis" : "tu as relevé un défi") : null;
  const points = [...hausses, ...(defi ? [defi] : [])].slice(0, 3);
  if (points.length) {
    const debut = p ? `${p}, quel beau mois ! ` : "Quel beau mois ! ";
    return `${debut}${majuscule(listeFr(points))}. Je suis fière de toi : garde ce cap, tu es sur le bon chemin 💪`;
  }
  if (baisses >= 2) {
    return `${p ? `${p}, ce` : "Ce"} mois-ci a été un peu plus chargé, je le vois. Pas de culpabilité : on ne cherche pas la perfection, on cherche la régularité. Choisis un seul petit objectif pour le mois qui vient, et on repart ensemble 💛`;
  }
  return `${p ? `${p}, merci` : "Merci"} d’avoir pris soin de toi ce mois-ci. Les choses bougent doucement, et c’est normal : ce sont les petites habitudes répétées qui font la différence. Choisis un objectif simple pour le mois qui vient, je t’accompagne 💛`;
}

/** Idées d'objectif pour le mois suivant (3 au plus), selon ce qui peut le plus l'aider. */
export function objectifsSuggeres(a: StatsMois): string[] {
  const idees: string[] = [];
  if (a.sommeil === null || a.sommeil < 7) idees.push("Me coucher à heure fixe au moins 5 soirs par semaine");
  if (a.seances < 4) idees.push("Faire 2 séances express par semaine");
  if (a.pas === null || a.pas < 7000) idees.push("Marcher 20 minutes au moins 3 fois par semaine");
  if (a.eau === null || a.eau < 1.5) idees.push("Boire un grand verre d’eau à chaque repas");
  if (a.joursRemplis < 15) idees.push("Remplir mon journal 5 jours sur 7");
  if (a.energie !== null && a.energie < 3) idees.push("Prendre un vrai petit-déjeuner chaque matin");
  idees.push("Cuisiner au moins une recette du menu de la semaine", "Participer au défi du mois");
  return [...new Set(idees)].slice(0, 3);
}

/** Objectif écrit ou choisi : une phrase courte. */
export function lireObjectif(brut: string): { objectif?: string; erreur?: string } {
  const objectif = brut.replace(/\s+/g, " ").trim().slice(0, 160);
  if (objectif.length < 3) return { erreur: "Écris ton objectif en quelques mots (ou choisis une idée)." };
  return { objectif };
}

/** Texte de la notification (sans chiffres). */
export const texteNotificationBilan = (mois: string) => `Ton bilan de ${nomMois(mois)} est prêt : viens voir ton mois et choisir ton objectif 💛`;
