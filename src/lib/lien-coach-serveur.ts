import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { etatVisio, moisDe } from "./lien-coach";
import { createAdminClient } from "./supabase/admin";
import { themePourMois } from "./themes-depart";

export type Theme = {
  id: string;
  mois: string;
  titre: string;
  intro: string;
  actions: string[];
  audio_id: string | null;
  ressource_ids: string[];
  recette_ids: string[];
  publie: boolean;
  /** Thème mis en place automatiquement (banque de thèmes), pas encore retouché par la coach. */
  auto?: boolean;
};
export type Visio = {
  id: string;
  debut: string;
  duree_minutes: number;
  titre: string;
  description: string;
  lien: string | null;
  replay_youtube: string | null;
  publie: boolean;
};
export type QuestionPubliee = { id: string; mois: string; question: string; reponse: string; repondu_le: string };
export type MaQuestion = { id: string; mois: string; question: string; reponse: string | null; statut: string; repondu_le: string | null; vu_le: string | null };

export const COLONNES_THEME = "id, mois, titre, intro, actions, audio_id, ressource_ids, recette_ids, publie";
export const COLONNES_VISIO = "id, debut, duree_minutes, titre, description, lien, replay_youtube, publie";

/**
 * Met en place le thème automatique du mois s'il n'y en a pas encore (jamais à la place d'un thème
 * de la coach, même en brouillon). Clé secrète : appelé par le serveur (tâche du matin, première lecture).
 */
export async function assurerTheme(admin: SupabaseClient, mois: string): Promise<void> {
  const t = themePourMois(mois);
  const ligne = { mois, titre: t.titre, intro: t.intro, actions: t.actions, publie: true };
  const { error } = await admin.from("themes_mois").upsert({ ...ligne, auto: true }, { onConflict: "mois", ignoreDuplicates: true });
  // Avant la mise à jour 0051 (pas encore de colonne « auto ») : sans elle.
  if (error && ["42703", "PGRST204"].includes(error.code ?? "")) await admin.from("themes_mois").upsert(ligne, { onConflict: "mois", ignoreDuplicates: true });
}

/**
 * Le thème publié du mois (la RLS ne montre aux membres que les thèmes publiés). S'il n'y en a aucun,
 * le thème automatique est mis en place. null avant la mise à jour 0050.
 */
export async function lireTheme(supabase: SupabaseClient, mois: string): Promise<Theme | null> {
  const lire = () => supabase.from("themes_mois").select(COLONNES_THEME).eq("mois", mois).maybeSingle<Theme>();
  const { data, error } = await lire();
  if (error) return null;
  if (data || !process.env.SUPABASE_SECRET_KEY) return data ?? null;
  await assurerTheme(createAdminClient(), mois).catch(() => undefined);
  return (await lire()).data ?? null;
}

/** La prochaine visio (ou celle en cours) et les replays, du plus récent au plus ancien. */
export async function lireVisios(supabase: SupabaseClient, maintenant = new Date()): Promise<{ prochaine: Visio | null; replays: Visio[] }> {
  const { data, error } = await supabase.from("visios").select(COLONNES_VISIO).eq("publie", true).order("debut", { ascending: false }).limit(40).returns<Visio[]>();
  if (error) return { prochaine: null, replays: [] };
  const t = maintenant.getTime();
  const avenir = (data ?? []).filter((v) => new Date(v.debut).getTime() + v.duree_minutes * 60000 >= t).sort((a, b) => a.debut.localeCompare(b.debut));
  return { prochaine: avenir[0] ?? null, replays: (data ?? []).filter((v) => v.replay_youtube).slice(0, 12) };
}

/** Tout ce que montre la page « Avec Cindy » à une membre (coachée ou abonnée). */
export async function chargerAvecCindy(supabase: SupabaseClient, moi: string, aujourdhui: string) {
  const mois = moisDe(aujourdhui);
  const [theme, visios, { data: mesQuestions }, { data: publiees }] = await Promise.all([
    lireTheme(supabase, mois),
    lireVisios(supabase),
    supabase.from("questions_cindy").select("id, mois, question, reponse, statut, repondu_le, vu_le").eq("cliente_id", moi).order("mois", { ascending: false }).limit(12).returns<MaQuestion[]>(),
    supabase.rpc("questions_publiees", { p_limite: 30 }).returns<QuestionPubliee[]>(),
  ]);
  const [{ data: faites }, { data: ressources }, { data: recettes }] = theme
    ? await Promise.all([
        supabase.from("themes_actions_faites").select("action").eq("theme_id", theme.id).eq("cliente_id", moi),
        theme.ressource_ids.length || theme.audio_id
          ? supabase.from("ressources").select("id, titre").in("id", [...theme.ressource_ids, ...(theme.audio_id ? [theme.audio_id] : [])])
          : Promise.resolve({ data: [] as { id: string; titre: string }[] }),
        theme.recette_ids.length ? supabase.from("recettes").select("id, titre").in("id", theme.recette_ids) : Promise.resolve({ data: [] as { id: string; titre: string }[] }),
      ])
    : [{ data: [] }, { data: [] }, { data: [] }];
  return {
    mois,
    theme,
    faites: new Set(((faites ?? []) as { action: number }[]).map((f) => f.action)),
    // La RLS ne renvoie que ce qu'elle a le droit de voir (ex. les fiches cochées « pour les abonnées »).
    ressources: (ressources ?? []) as { id: string; titre: string }[],
    recettes: (recettes ?? []) as { id: string; titre: string }[],
    ...visios,
    etatProchaine: visios.prochaine ? etatVisio(visios.prochaine, Date.now()) : null,
    maQuestion: (mesQuestions ?? []).find((q) => q.mois === mois) ?? null,
    mesReponses: (mesQuestions ?? []).filter((q) => q.reponse && q.statut === "privee"),
    publiees: (publiees ?? []) as QuestionPubliee[],
  };
}
