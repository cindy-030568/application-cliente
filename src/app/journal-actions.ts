"use server";

import { after } from "next/server";
import { revalidatePath } from "next/cache";
import { lireFormule } from "@/lib/abonnees-serveur";
import { lireSession } from "@/lib/auth";
import { aujourdhuiParis } from "@/lib/bilan";
import { journalFige, lireHeures, lireNombre } from "@/lib/journal";
import { JOURS_TABLEAU, colonnesJournal, joursDuTableau, regrouperModifications, type Modification } from "@/lib/journal-colonnes";
import { detecterAlerte } from "@/lib/alertes-notes";
import { notifierCoach } from "@/lib/notifications-coach";
import { ajouterJours } from "@/lib/bilan";
import { lireSymptomes, messageRetention } from "@/lib/cycle";
import { lireCycle } from "@/lib/cycle-serveur";

/** Message quand le coaching est terminé (statut « terminé » ou date de fin passée) : le journal se relit, ne se remplit plus. */
const JOURNAL_FIGE = "Ton suivi est terminé : ton journal reste là pour que tu le relises, mais il ne se remplit plus 💛";

export type EtatJournal = { erreur?: string; succes?: string; /** Message doux (cycle) à afficher après l'enregistrement. */ doux?: string };

const BORNES = {
  poids: [20, 400],
  tour_taille: [20, 300],
  sommeil: [0, 24],
  hydratation: [0, 15],
  pas: [0, 150000],
} as const;

/** Enregistre (ou corrige) la journée de la cliente connectée. */
export async function enregistrerJournee(_e: EtatJournal, formData: FormData): Promise<EtatJournal> {
  const session = await lireSession();
  if (!session || session.profil.role !== "cliente") return { erreur: "Ta session a expiré. Reconnecte-toi, puis réessaie." };
  const jour = String(formData.get("jour") ?? "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(jour) || jour > aujourdhuiParis() || jour < "2020-01-01") return { erreur: "La date n’est pas valide." };
  const { data: statut } = await session.supabase
    .from("clientes")
    .select("statut, date_fin, formule")
    .eq("id", session.profil.id)
    .maybeSingle<{ statut: string; date_fin: string | null; formule?: string | null }>();
  if (statut && statut.formule !== "abonnement" && journalFige(statut, aujourdhuiParis())) return { erreur: JOURNAL_FIGE };

  const ligne: Record<string, number | string | boolean | string[] | null> = { cliente_id: session.profil.id, jour };
  const texte = (k: string) => String(formData.get(k) ?? "");
  for (const [cle, [min, max]] of Object.entries(BORNES)) {
    if (!formData.has(cle)) continue;
    const v = cle === "sommeil" ? lireHeures(texte(cle)) : lireNombre(texte(cle));
    if (v !== null && (Number.isNaN(v) || v < min || v > max)) {
      const noms: Record<string, string> = { poids: "Le poids", tour_taille: "Le tour de taille", sommeil: "Le sommeil", hydratation: "L’hydratation", pas: "Le nombre de pas" };
      return { erreur: `${noms[cle]} n’est pas valide.` };
    }
    ligne[cle] = v === null ? null : cle === "pas" ? Math.round(v) : Math.round(v * 100) / 100;
  }
  for (const cle of ["trainings", "stress", "digestion", "energie"]) {
    // L'énergie (0046) n'est proposée que dans le journal simple des abonnées.
    if (cle === "energie" && !formData.has("energie_proposee")) continue;
    const v = texte(cle);
    const n = v === "" ? null : Number(v);
    const [min, max] = cle === "trainings" ? [0, 5] : [1, 5];
    if (n !== null && (!Number.isInteger(n) || n < min || n > max)) return { erreur: "Une des notes n’est pas valide." };
    ligne[cle] = n;
  }
  ligne.regles = formData.get("regles") === "on";
  ligne.observations = texte("observations").trim().slice(0, 1000) || null;
  // Symptômes de périménopause : seulement si la case est proposée (suivi choisi par la cliente).
  if (formData.has("symptomes_proposes")) ligne.symptomes = lireSymptomes(formData.getAll("symptomes"));

  // Ce qui existait déjà ce jour-là : la coach n'est prévenue qu'une fois par journée, et d'une note à lire vite que si elle est nouvelle.
  const { data: avant } = await session.supabase
    .from("journal_quotidien")
    .select("observations")
    .eq("cliente_id", session.profil.id)
    .eq("jour", jour)
    .maybeSingle<{ observations: string | null }>();
  const { error } = await session.supabase.from("journal_quotidien").upsert(ligne, { onConflict: "cliente_id,jour" });
  if (error) return { erreur: "Ta journée n’a pas pu être enregistrée. Réessaie dans un instant." };
  const clienteId = session.profil.id;
  // Une abonnée (sans coaching) : son journal est à elle, la coach n'est jamais prévenue.
  if ((await lireFormule(session.supabase, clienteId)) === "abonnement") {
    revalidatePath("/espace/journal");
    revalidatePath("/espace");
    return { succes: "Journée enregistrée ✓" };
  }
  const note = ligne.observations as string | null;
  const motif = note && note !== avant?.observations ? detecterAlerte(note) : null;
  const nouvelle = !avant;
  if (motif || nouvelle) {
    after(async () => {
      if (motif) await notifierCoach({ type: "alerte", clienteId, motif, source: "journal" });
      if (nouvelle) await notifierCoach({ type: "journal", clienteId });
    });
  }
  revalidatePath("/suivi/journal");
  revalidatePath("/");
  return { succes: "Journée enregistrée ✓", doux: await messageDoux(session.supabase, clienteId, jour, ligne.poids as number | null | undefined) };
}

/** Cycle : si le poids monte pendant une phase de rétention d'eau, un mot rassurant (jamais un avis médical). */
async function messageDoux(supabase: NonNullable<Awaited<ReturnType<typeof lireSession>>>["supabase"], clienteId: string, jour: string, poids: number | null | undefined) {
  if (typeof poids !== "number") return undefined;
  const cycle = await lireCycle(supabase, clienteId);
  if (cycle?.mode !== "cycle") return undefined;
  const [{ data: lignes }, { data: fiche }] = await Promise.all([
    supabase.from("journal_quotidien").select("jour, poids, regles").eq("cliente_id", clienteId).gte("jour", ajouterJours(jour, -75)).lte("jour", jour),
    supabase.from("clientes").select("mode_sans_chiffres").eq("id", clienteId).maybeSingle<{ mode_sans_chiffres: boolean }>(),
  ]);
  return (
    messageRetention({
      mode: cycle.mode,
      sansChiffres: Boolean(fiche?.mode_sans_chiffres),
      jour,
      poidsDuJour: poids,
      pesees: (lignes ?? []).map((l) => ({ jour: l.jour as string, poids: l.poids === null ? null : Number(l.poids) })),
      joursRegles: (lignes ?? []).filter((l) => l.regles).map((l) => l.jour as string),
      duree: cycle.duree,
    }) ?? undefined
  );
}

/** La cliente choisit ce qu'elle suit : rien, son cycle (avec sa durée habituelle) ou sa périménopause. */
export async function definirSuiviCycle(mode: string, duree: number): Promise<EtatJournal> {
  const session = await lireSession();
  if (!session || session.profil.role !== "cliente") return { erreur: "Ta session a expiré. Reconnecte-toi, puis réessaie." };
  if (!["aucun", "cycle", "perimenopause"].includes(mode) || !Number.isInteger(duree) || duree < 21 || duree > 45) return { erreur: "Ce choix n’est pas valide." };
  const { error } = await session.supabase.rpc("definir_suivi_cycle", { p_mode: mode, p_duree: duree });
  if (error) return { erreur: "Ça n’a pas fonctionné. Réessaie." };
  revalidatePath("/profil");
  revalidatePath("/suivi/journal");
  return { succes: mode === "aucun" ? "C’est noté : rien n’est suivi." : "C’est noté ✓" };
}

/** Heure du rappel quotidien du journal (« 20:30 »), ou null pour le couper. */
export async function definirRappelJournal(heure: string | null): Promise<EtatJournal> {
  const session = await lireSession();
  if (!session || session.profil.role !== "cliente") return { erreur: "Ta session a expiré. Reconnecte-toi, puis réessaie." };
  if (heure !== null && !/^([01]\d|2[0-3]):[0-5]\d$/.test(String(heure))) return { erreur: "L’heure n’est pas valide." };
  const { error } = await session.supabase.rpc("definir_rappel_journal", { p_heure: heure });
  if (error) return { erreur: "Ça n’a pas fonctionné. Réessaie." };
  revalidatePath("/suivi/journal");
  return { succes: heure ? `C’est noté : rappel chaque jour à ${heure.replace(":", " h ")}.` : "Rappel quotidien coupé." };
}

/**
 * « Remplir plusieurs jours » : enregistre d'un coup les cases changées du tableau.
 * Seules les colonnes modifiées sont écrites : le reste de chaque journée est gardé.
 */
export async function enregistrerPlusieursJours(modifs: Modification[]): Promise<EtatJournal & { enregistres?: number }> {
  const session = await lireSession();
  if (!session || session.profil.role !== "cliente") return { erreur: "Ta session a expiré. Reconnecte-toi, puis réessaie." };
  if (!Array.isArray(modifs) || modifs.length === 0) return { erreur: "Rien n’a changé dans le tableau." };
  if (modifs.length > 300) return { erreur: "Trop de cases d’un coup : enregistre en deux fois." };
  const clienteId = session.profil.id;
  const { data: fiche } = await session.supabase
    .from("clientes")
    .select("date_debut, mode_sans_chiffres, statut, date_fin")
    .eq("id", clienteId)
    .maybeSingle<{ date_debut: string | null; mode_sans_chiffres: boolean; statut: string; date_fin: string | null }>();
  const abonnee = (await lireFormule(session.supabase, clienteId)) === "abonnement";
  if (fiche && !abonnee && journalFige(fiche, aujourdhuiParis())) return { erreur: JOURNAL_FIGE };
  const colonnes = colonnesJournal({ simple: abonnee, sansChiffres: Boolean(fiche?.mode_sans_chiffres) }).map((c) => c.cle);
  const auj = aujourdhuiParis();
  const debut = fiche?.date_debut && fiche.date_debut <= auj ? fiche.date_debut : null;
  const r = regrouperModifications(modifs, joursDuTableau(auj, abonnee ? null : debut, JOURS_TABLEAU), colonnes);
  if ("erreur" in r) return { erreur: r.erreur };

  const jours = r.lignes.map((l) => l.jour);
  const { data: existants } = await session.supabase.from("journal_quotidien").select("jour").eq("cliente_id", clienteId).in("jour", jours);
  const dejaLa = new Set((existants ?? []).map((e) => e.jour as string));
  for (const l of r.lignes) {
    // Une journée à la fois : seules ses colonnes changées sont écrites (le reste de la journée est gardé).
    const { error } = await session.supabase.from("journal_quotidien").upsert({ cliente_id: clienteId, jour: l.jour, ...l.valeurs }, { onConflict: "cliente_id,jour" });
    if (error) return { erreur: "Le tableau n’a pas pu être enregistré en entier. Réessaie dans un instant." };
  }
  const nouveaux = jours.filter((j) => !dejaLa.has(j)).length;
  if (abonnee) {
    revalidatePath("/espace/journal");
    revalidatePath("/espace");
  } else {
    if (nouveaux) after(() => notifierCoach({ type: "journal", clienteId }));
    revalidatePath("/suivi/journal");
    revalidatePath("/");
  }
  const n = r.lignes.length;
  return { succes: `C’est enregistré ✓ (${n} jour${n > 1 ? "s" : ""})`, enregistres: n };
}

/** Elle a lu mes réponses à ses observations (le badge « Je t'ai répondu » disparaît). */
export async function marquerReponsesJournalVues(): Promise<void> {
  const session = await lireSession();
  if (!session || session.profil.role !== "cliente") return;
  // Sans revalidation : « Nouveau » reste affiché pendant cette lecture, l'accueil (dynamique) se met à jour seul.
  await session.supabase.rpc("marquer_reponses_journal_vues");
}
