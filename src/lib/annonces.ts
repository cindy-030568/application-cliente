/**
 * Annonces de la coach : à qui envoyer la notification.
 * Logique pure, testée.
 */

/** À qui part une annonce (mise à jour 0055). */
export const AUDIENCES_ANNONCE = {
  toutes: "Toutes (suivi + abonnées)",
  coachees: "Mes clientes en suivi",
  abonnees: "Mes abonnées",
} as const;
export type AudienceAnnonce = keyof typeof AUDIENCES_ANNONCE;

/** Le choix du formulaire (« toutes » par défaut). */
export function lireAudience(v: unknown): AudienceAnnonce {
  return v === "coachees" || v === "abonnees" ? v : "toutes";
}

/** L'audience d'une annonce enregistrée (sans colonne, avant 0055 : clientes en suivi). */
export function audienceDe(a: { audience?: string | null }): AudienceAnnonce {
  return a.audience === "toutes" || a.audience === "abonnees" ? a.audience : "coachees";
}

/** Pour le message de confirmation : « toutes tes clientes », « tes abonnées »… */
export function destinatairesAnnonce(audience: AudienceAnnonce): string {
  return audience === "toutes" ? "toutes tes clientes (suivi + abonnées)" : audience === "abonnees" ? "tes abonnées" : "tes clientes en suivi";
}

/** Le message affiché à la coach après l'envoi (les abonnées n'ont pas encore de notifications). */
export function confirmationAnnonce(audience: AudienceAnnonce, notifier: boolean, clientesNotifiees: number): string {
  let texte = `Publié ✓ Le message reste 24 h sur l’accueil de ${destinatairesAnnonce(audience)}.`;
  if (notifier && audience !== "abonnees") {
    const n = clientesNotifiees;
    texte += ` Notification reçue par ${n} cliente${n > 1 ? "s" : ""} en suivi (celles qui les ont activées).`;
  }
  if (audience !== "coachees") texte += " Tes abonnées le verront en ouvrant leur appli.";
  return texte;
}

/** Les liens de l'annonce, version espace abonnées (null : pas d'équivalent, elle reste sur son accueil). */
const LIENS_ABONNEE: Record<string, string> = {
  "/communaute": "/espace/communaute",
  "/recettes": "/espace/recettes",
  "/ressources": "/espace/ressources",
  "/suivi/journal": "/espace/journal",
  "/suivi": "/espace/journal",
};
export function lienAbonnee(lien: string | null | undefined): string | null {
  return (lien && LIENS_ABONNEE[lien]) || null;
}

/**
 * Les appareils à prévenir selon l'audience :
 * - coachées (pas les abonnées), et si demandé seulement celles sans suivi sport ;
 * - abonnées seulement si elles sont joignables (actives, pas en pause), jamais pour un message « sans suivi sport ».
 */
export function appareilsAnnonce<T extends { cliente_id: string; clientes: { suivi_sport?: boolean | null } | null }>(
  appareils: T[],
  abonnees: Set<string>,
  sansSportSeulement = false,
  audience: AudienceAnnonce = "coachees",
  abonneesJoignables: Set<string> = new Set(),
): T[] {
  return appareils.filter((x) => {
    if (abonnees.has(x.cliente_id)) return audience !== "coachees" && !sansSportSeulement && abonneesJoignables.has(x.cliente_id);
    return audience !== "abonnees" && (!sansSportSeulement || x.clientes?.suivi_sport === false);
  });
}

/** Message proposé pour annoncer les séances express aux clientes sans suivi sport (modifiable avant l'envoi). */
export const MESSAGE_EXPRESS_SANS_SPORT =
  "Du nouveau dans ton appli 💛 Les séances express sont maintenant pour toi aussi : des petites séances guidées de 5 à 30 min, à faire chez toi, même sans matériel ⚡ Et tu peux remplir plusieurs jours de ton journal d’un coup. Viens voir !";
