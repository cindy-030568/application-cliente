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
  "Nouveau pour toi : les séances express sont dans ton appli ⚡ Des petites séances guidées de 5 à 30 min, à faire chez toi, même sans matériel. Pour les jours où tu as envie de bouger un peu 💛";
