/**
 * Fidélité des abonnées (étape 6) : logique pure, testée.
 * - Pause d'un mois (abonnement au mois), qui commence à la fin de la période déjà payée ; une par an.
 * - Écran « Arrêter mon abonnement » : raisons, passage à l'année (économie affichée).
 */
import { ajouterJours, joursEntre } from "./bilan";

/** « 2031-01-31 » + 1 mois → « 2031-02-28 » (dernier jour du mois si besoin). */
export function ajouterMois(jour: string, n: number): string {
  const [a, m, j] = jour.split("-").map(Number);
  const cible = new Date(Date.UTC(a, m - 1 + n, 1));
  const dernier = new Date(Date.UTC(cible.getUTCFullYear(), cible.getUTCMonth() + 1, 0)).getUTCDate();
  cible.setUTCDate(Math.min(j, dernier));
  return cible.toISOString().slice(0, 10);
}

export const JOURS_ENTRE_DEUX_PAUSES = 365;

export const RAISONS_ARRET = {
  prix: "C’est trop cher pour moi en ce moment",
  temps: "Je n’ai pas le temps de m’en servir",
  peu_utilise: "Je ne l’utilise pas assez",
  contenu: "Le contenu ne me correspond pas",
  coaching: "Je passe au coaching",
  pause_vie: "Une période compliquée (santé, famille, travail…)",
  autre: "Autre raison",
} as const;
export type RaisonArret = keyof typeof RAISONS_ARRET;
export const estRaison = (r: unknown): r is RaisonArret => typeof r === "string" && r in RAISONS_ARRET;

/** Raison (facultative) et commentaire (facultatif, 500 caractères au plus). */
export function lireRaison(f: { raison?: string | null; commentaire?: string | null }): { raison: RaisonArret | null; commentaire: string | null } {
  const commentaire = (f.commentaire ?? "").replace(/\s+/g, " ").trim().slice(0, 500);
  return { raison: estRaison(f.raison) ? f.raison : null, commentaire: commentaire || null };
}

export type EtatPause = {
  abonnement_formule: string | null;
  abonnement_fin_periode: string | null;
  abonnement_resilie: boolean;
  abonnement_statut: string | null;
  abonnement_pause_des?: string | null;
  abonnement_pause_jusqu_au?: string | null;
  derniere_pause_le?: string | null;
};

/** En pause aujourd'hui : l'espace est fermé (même règle que la base, est_abonnee_active). */
export function enPause(e: Pick<EtatPause, "abonnement_pause_des" | "abonnement_pause_jusqu_au">, aujourdhui: string): boolean {
  if (!e.abonnement_pause_jusqu_au) return false;
  return aujourdhui < e.abonnement_pause_jusqu_au && (!e.abonnement_pause_des || aujourdhui >= e.abonnement_pause_des);
}

/** Pause demandée mais pas encore commencée (elle profite encore de la période payée). */
export function pausePrevue(e: Pick<EtatPause, "abonnement_pause_des" | "abonnement_pause_jusqu_au">, aujourdhui: string): boolean {
  return Boolean(e.abonnement_pause_jusqu_au && e.abonnement_pause_des && aujourdhui < e.abonnement_pause_des);
}

/** Dates de la pause : de la fin de la période payée à un mois plus tard. */
export function datesPause(finPeriode: string): { des: string; jusquAu: string } {
  return { des: finPeriode, jusquAu: ajouterMois(finPeriode, 1) };
}

/**
 * Peut-elle faire une pause ? Abonnement au mois, en cours (paiement à jour), pas déjà arrêté,
 * pas de pause en cours ou prévue, et pas de pause dans les 12 derniers mois.
 */
export function pausePossible(e: EtatPause, aujourdhui: string): { ok: true; des: string; jusquAu: string } | { ok: false; raison: string } {
  if (e.abonnement_formule !== "mensuel") return { ok: false, raison: "La pause est proposée pour l’abonnement au mois." };
  if (e.abonnement_statut && e.abonnement_statut !== "active") return { ok: false, raison: "La pause n’est possible que si ton abonnement est à jour." };
  if (e.abonnement_resilie) return { ok: false, raison: "Ton abonnement est déjà arrêté." };
  if (e.abonnement_pause_jusqu_au && aujourdhui < e.abonnement_pause_jusqu_au) return { ok: false, raison: "Une pause est déjà prévue." };
  if (!e.abonnement_fin_periode || e.abonnement_fin_periode < aujourdhui) return { ok: false, raison: "La fin de ta période en cours est introuvable. Écris-moi, je regarde." };
  if (e.derniere_pause_le && joursEntre(e.derniere_pause_le, aujourdhui) < JOURS_ENTRE_DEUX_PAUSES) {
    return { ok: false, raison: `Tu as déjà fait une pause cette année : la prochaine sera possible à partir du ${ajouterJours(e.derniere_pause_le, JOURS_ENTRE_DEUX_PAUSES)}.` };
  }
  return { ok: true, ...datesPause(e.abonnement_fin_periode) };
}

/**
 * Moment où Stripe recommence à prélever : la veille de la fin de la pause, vers midi (heure de Paris).
 * Le prélèvement de début de pause est annulé, celui de la fin de pause a lieu normalement.
 */
export function repriseStripe(jusquAu: string): number {
  const veille = ajouterJours(jusquAu, -1);
  // 11 h UTC = midi (hiver) ou 13 h (été) à Paris.
  return Math.floor(Date.parse(`${veille}T11:00:00Z`) / 1000);
}

/** Économie du passage à l'année : montant (centimes) et nombre de mois « offerts ». null si pas d'économie. */
export function economieAnnuelle(mensuel: number | null, annuel: number | null): { centimes: number; mois: number } | null {
  if (!mensuel || !annuel || mensuel <= 0) return null;
  const centimes = mensuel * 12 - annuel;
  if (centimes <= 0) return null;
  return { centimes, mois: Math.floor((centimes / mensuel) * 10) / 10 };
}

export const euros = (centimes: number) => new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" }).format(centimes / 100);

/** « 1,5 mois offert », « 2 mois offerts » */
export function texteMoisOfferts(mois: number): string {
  const n = mois.toLocaleString("fr-FR", { maximumFractionDigits: 1 });
  return `${n} mois offert${mois >= 2 ? "s" : ""}`;
}
