/**
 * Étape 5, le lien avec la coach : logique pure, testée.
 * Thème du mois (une action par semaine), visios (heure de Paris, rappels), « Ma question à Cindy ».
 */
import { idYoutube } from "./youtube";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Premier jour du mois d'une date AAAA-MM-JJ. */
export const moisDe = (jour: string) => `${jour.slice(0, 7)}-01`;

const formatMois = new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric", timeZone: "UTC" });
/** « janvier 2031 » */
export const libelleMois = (mois: string) => formatMois.format(new Date(`${mois.slice(0, 7)}-01T00:00:00Z`));

/** L'action à mettre en avant aujourd'hui : la 1re la première semaine, la 2e la deuxième… */
export function actionDeLaSemaine(jour: string, nbActions: number): number | null {
  if (nbActions < 1) return null;
  const j = Number(jour.slice(8, 10));
  return Math.min(Math.floor((j - 1) / 7), nbActions - 1);
}

// ---------------------------------------------------------------- Thème du mois

export type ValeursTheme = {
  mois: string;
  titre: string;
  intro: string;
  actions: string[];
  audio_id: string | null;
  ressource_ids: string[];
  recette_ids: string[];
};

export function lireFormulaireTheme(f: {
  mois?: string;
  titre?: string;
  intro?: string;
  actions?: string;
  audio_id?: string;
  ressource_ids?: string[];
  recette_ids?: string[];
}): { valeurs: ValeursTheme; erreur?: undefined } | { valeurs?: undefined; erreur: string } {
  const mois = (f.mois ?? "").trim();
  if (!/^\d{4}-(0[1-9]|1[0-2])(-01)?$/.test(mois)) return { erreur: "Choisis le mois du thème." };
  const titre = (f.titre ?? "").trim().slice(0, 100);
  if (!titre) return { erreur: "Donne un titre au thème (ex. « Mieux dormir »)." };
  const actions = (f.actions ?? "")
    .split("\n")
    .map((a) => a.replace(/^\s*(?:[-•*]|\d+[.)])\s*/, "").trim())
    .filter(Boolean);
  if (actions.length > 5) return { erreur: "5 actions au plus (une par semaine)." };
  if (actions.some((a) => a.length > 200)) return { erreur: "Une action tient en une phrase courte (200 caractères au plus)." };
  const ids = (liste: string[] | undefined) => [...new Set((liste ?? []).filter((x) => UUID.test(x)))].slice(0, 8);
  return {
    valeurs: {
      mois: `${mois.slice(0, 7)}-01`,
      titre,
      intro: (f.intro ?? "").trim().slice(0, 4000),
      actions,
      audio_id: f.audio_id && UUID.test(f.audio_id) ? f.audio_id : null,
      ressource_ids: ids(f.ressource_ids),
      recette_ids: ids(f.recette_ids),
    },
  };
}

// ---------------------------------------------------------------- Visios (heure de Paris)

/** Décalage de Paris par rapport à UTC (en minutes) à un instant donné (heure d'été comprise). */
function decalageParis(instant: number): number {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Paris", hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" })
      .formatToParts(new Date(instant))
      .map((x) => [x.type, x.value]),
  );
  return (Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute) - instant) / 60000;
}

/** « 2031-01-08 » + « 19:30 » (heure de Paris) → instant ISO (UTC). */
export function parisVersIso(jour: string, heure: string): string | null {
  const d = jour.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const h = heure.match(/^([01]\d|2[0-3]):([0-5]\d)$/);
  if (!d || !h) return null;
  const naif = Date.UTC(+d[1], +d[2] - 1, +d[3], +h[1], +h[2]);
  let instant = naif - decalageParis(naif) * 60000;
  instant = naif - decalageParis(instant) * 60000;
  return new Date(instant).toISOString();
}

/** Instant ISO → { jour, heure } à Paris (pour pré-remplir le formulaire). */
export function isoVersParis(iso: string): { jour: string; heure: string } {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Paris", hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" })
      .formatToParts(new Date(iso))
      .map((x) => [x.type, x.value]),
  );
  return { jour: `${p.year}-${p.month}-${p.day}`, heure: `${p.hour}:${p.minute}` };
}

const formatJour = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/Paris" });
/** « jeudi 8 janvier à 19:30 » (heure de Paris) */
export const dateVisio = (iso: string) => `${formatJour.format(new Date(iso))} à ${isoVersParis(iso).heure}`;

export type ValeursVisio = { debut: string; duree_minutes: number; titre: string; description: string; lien: string | null; replay_youtube: string | null };

export function lireFormulaireVisio(f: {
  jour?: string;
  heure?: string;
  duree?: string;
  titre?: string;
  description?: string;
  lien?: string;
  replay?: string;
}): { valeurs: ValeursVisio; erreur?: undefined } | { valeurs?: undefined; erreur: string } {
  const debut = parisVersIso((f.jour ?? "").trim(), (f.heure ?? "").trim());
  if (!debut) return { erreur: "Choisis le jour et l’heure de la visio." };
  const titre = (f.titre ?? "").trim().slice(0, 120);
  if (!titre) return { erreur: "Donne un titre à la visio." };
  const duree = Math.round(Number(f.duree || 60));
  if (!Number.isFinite(duree) || duree < 10 || duree > 240) return { erreur: "La durée est entre 10 et 240 minutes." };
  const lienBrut = (f.lien ?? "").trim();
  let lien: string | null = null;
  if (lienBrut) {
    try {
      const u = new URL(lienBrut);
      if (u.protocol !== "https:") throw new Error();
      lien = u.toString();
    } catch {
      return { erreur: "Le lien de la visio commence par https:// (Google Meet, Zoom…)." };
    }
  }
  const replayBrut = (f.replay ?? "").trim();
  const replay = replayBrut ? idYoutube(replayBrut) : null;
  if (replayBrut && !replay) return { erreur: "Le lien du replay doit être une vidéo YouTube." };
  return { valeurs: { debut, duree_minutes: duree, titre, description: (f.description ?? "").trim().slice(0, 2000), lien, replay_youtube: replay } };
}

/** Où en est la visio : à venir, en cours (le lien s'ouvre 15 min avant), passée. */
export function etatVisio(v: { debut: string; duree_minutes: number }, maintenant: number): "a_venir" | "en_cours" | "passee" {
  const debut = new Date(v.debut).getTime();
  if (maintenant < debut - 15 * 60000) return "a_venir";
  if (maintenant <= debut + v.duree_minutes * 60000) return "en_cours";
  return "passee";
}

/** Rappel à envoyer maintenant : la veille (dans les 24 h), puis 1 h avant ; chacun une seule fois. */
export function rappelVisioDu(v: { debut: string; rappel_veille_le: string | null; rappel_heure_le: string | null }, maintenant: number): "veille" | "heure" | null {
  const avant = new Date(v.debut).getTime() - maintenant;
  if (avant <= 0) return null;
  if (avant <= 60 * 60000) return v.rappel_heure_le ? null : "heure";
  if (avant <= 24 * 60 * 60000) return v.rappel_veille_le ? null : "veille";
  return null;
}

// ---------------------------------------------------------------- Ma question à Cindy

export function lireQuestion(brut: string): { question?: string; erreur?: string } {
  const question = brut.replace(/\s+\n/g, "\n").trim().slice(0, 1000);
  if (question.length < 5) return { erreur: "Écris ta question (quelques mots suffisent)." };
  return { question };
}

export const STATUTS_QUESTION = {
  en_attente: "En attente",
  publiee: "Réponse publiée",
  visio: "Réponse en visio",
  privee: "Réponse privée",
} as const;
export type StatutQuestion = keyof typeof STATUTS_QUESTION;
