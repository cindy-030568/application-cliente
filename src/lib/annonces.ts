/**
 * Annonces de la coach : à qui envoyer la notification.
 * Logique pure, testée.
 */

/** Les appareils à prévenir : clientes coachées (pas les abonnées), et si demandé seulement celles sans suivi sport. */
export function appareilsAnnonce<T extends { cliente_id: string; clientes: { suivi_sport?: boolean | null } | null }>(
  appareils: T[],
  abonnees: Set<string>,
  sansSportSeulement = false,
): T[] {
  return appareils.filter((x) => !abonnees.has(x.cliente_id) && (!sansSportSeulement || x.clientes?.suivi_sport === false));
}

/** Message proposé pour annoncer les séances express aux clientes sans suivi sport (modifiable avant l'envoi). */
export const MESSAGE_EXPRESS_SANS_SPORT =
  "Du nouveau dans ton appli 💛 Les séances express sont maintenant pour toi aussi : des petites séances guidées de 5 à 30 min, à faire chez toi, même sans matériel ⚡ Et tu peux remplir plusieurs jours de ton journal d’un coup. Viens voir !";
