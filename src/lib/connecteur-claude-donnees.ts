import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { texteBilanPourClaude } from "./bilan-claude";
import { libelleChamp } from "./champs";
import { ajouterJours, echeanceOuverte, joursEntre } from "./bilan";
import { ilYa, pseudonymiser, trancheAge, type NomOutil } from "./connecteur-claude";
import { lireJournal } from "./journal-serveur";
import { ageEn, texteChoix, type ContenuPlan } from "./plan-alimentaire";
import { lireProgramme, volume } from "./programme-sportif";
import { chargerBilans, chargerChamps } from "./suivi";
import type { Bilan } from "./types";

/**
 * Ce que Claude peut lire (lecture seule), toujours pseudonymisé : un code par cliente,
 * jamais de nom, d'email, de téléphone, de photo ni de date précise.
 * Seulement les clientes coachées dont le suivi n'est pas fermé (jamais les abonnées).
 * `admin` : client Supabase avec la clé secrète (le jeton de Claude a été vérifié avant).
 */

type Fiche = {
  id: string;
  code_anonyme: string;
  statut: string;
  date_debut: string | null;
  date_fin: string | null;
  frequence_bilan_jours: number;
  suivi_sport: boolean | null;
  mode_sans_chiffres: boolean;
  derniere_visite: string | null;
  profils: { prenom: string; nom: string } | { prenom: string; nom: string }[] | null;
};
const un = <T,>(x: T | T[] | null | undefined): T | undefined => (Array.isArray(x) ? x[0] : (x ?? undefined));
const noms = (f: Fiche) => {
  const p = un(f.profils);
  return [p?.prenom ?? "", ...(p?.nom ?? "").split(/\s+/)];
};
const COLONNES = "id, code_anonyme, statut, date_debut, date_fin, frequence_bilan_jours, suivi_sport, mode_sans_chiffres, derniere_visite, profils!inner(prenom, nom)";
const nombre = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 });
const semaineDe = (f: Fiche, jour: string) => (f.date_debut ? Math.max(1, Math.floor(joursEntre(f.date_debut, jour) / 7) + 1) : null);

async function clientesSuivies(admin: SupabaseClient): Promise<Fiche[]> {
  const { data } = await admin.from("clientes").select(COLONNES).eq("formule", "coaching").neq("statut", "fermee").returns<Fiche[]>();
  return (data ?? []).filter((c) => c.code_anonyme);
}

async function ficheParCode(admin: SupabaseClient, code: string): Promise<Fiche | null> {
  const { data } = await admin.from("clientes").select(COLONNES).eq("code_anonyme", code).eq("formule", "coaching").neq("statut", "fermee").maybeSingle<Fiche>();
  return data ?? null;
}

const INCONNUE = (code: string) => `Aucune cliente en suivi avec le code ${code}. Utilise vue_ensemble pour voir les codes.`;

// ---------------------------------------------------------------- vue_ensemble

async function vueEnsemble(admin: SupabaseClient, auj: string): Promise<string> {
  const clientes = await clientesSuivies(admin);
  if (!clientes.length) return "Aucune cliente en suivi pour le moment.";
  const ids = clientes.map((c) => c.id);
  const depuis = ajouterJours(auj, -13);
  const [{ data: bilans }, { data: journal }, { data: seances }, { data: reglages }] = await Promise.all([
    admin.from("bilans").select("id, cliente_id, date_mesure, echeance, saisi_par, retours_bilan(bilan_id)").in("cliente_id", ids).order("date_mesure", { ascending: false }).limit(2000),
    admin.from("journal_quotidien").select("cliente_id, jour").in("cliente_id", ids).gte("jour", depuis),
    admin.from("seances_faites").select("cliente_id, faite_le, ressenti").in("cliente_id", ids).gte("faite_le", `${depuis}T00:00:00Z`),
    admin.from("reglages").select("fenetre_bilan_jours").maybeSingle<{ fenetre_bilan_jours: number }>(),
  ]);
  const lignes = [`${clientes.length} cliente${clientes.length > 1 ? "s" : ""} en suivi (codes pseudonymes) :`, ""];
  for (const c of [...clientes].sort((a, b) => a.code_anonyme.localeCompare(b.code_anonyme))) {
    const siens = (bilans ?? []).filter((b) => b.cliente_id === c.id);
    const avecEcheance = siens.filter((b) => b.echeance);
    const aTraiter = avecEcheance.filter((b) => !(Array.isArray(b.retours_bilan) ? b.retours_bilan.length : b.retours_bilan) && b.saisi_par === c.id);
    const recues = new Set(avecEcheance.map((b) => b.echeance as string));
    const ouverte = c.statut === "active" ? echeanceOuverte(c.date_debut, c.frequence_bilan_jours, reglages?.fenetre_bilan_jours ?? 3, auj) : null;
    const attendu = ouverte && !recues.has(ouverte.echeance) ? (ouverte.statut === "en_retard" ? "bilan EN RETARD" : "bilan ouvert, pas encore envoyé") : null;
    const jours = new Set((journal ?? []).filter((j) => j.cliente_id === c.id).map((j) => j.jour)).size;
    const sesSeances = (seances ?? []).filter((s) => s.cliente_id === c.id);
    const ressentis = sesSeances.map((s) => s.ressenti).filter((r): r is number => typeof r === "number");
    const infos = [
      c.statut === "terminee" ? "suivi terminé (accès à vie)" : semaineDe(c, auj) ? `semaine ${semaineDe(c, auj)} du suivi` : null,
      siens[0] ? `dernier bilan ${ilYa(siens[0].date_mesure, auj)}` : "aucun bilan",
      aTraiter.length ? `${aTraiter.length} bilan${aTraiter.length > 1 ? "s" : ""} à traiter` : null,
      attendu,
      `journal ${jours}/14 j`,
      c.suivi_sport === false ? "sans suivi sport" : `${sesSeances.length} séance${sesSeances.length > 1 ? "s" : ""} en 14 j${ressentis.length ? ` (ressenti moyen ${nombre.format(ressentis.reduce((a, b) => a + b, 0) / ressentis.length)}/5)` : ""}`,
      c.derniere_visite ? `dernière visite ${ilYa(c.derniere_visite, auj)}` : "jamais connectée",
      c.mode_sans_chiffres ? "mode sans chiffres (ne pas parler de poids avec elle)" : null,
    ].filter(Boolean);
    lignes.push(`- ${c.code_anonyme} : ${infos.join(" · ")}`);
  }
  lignes.push("", "Ressenti des séances : 1 = très facile … 5 = très dur.");
  return lignes.join("\n");
}

// ---------------------------------------------------------------- suivi_cliente

function valeursBilan(b: Bilan, champs: Awaited<ReturnType<typeof chargerChamps>>, masquer: (t: string) => string, jours: number): string {
  const parties: string[] = [];
  for (const c of champs) {
    const v = b.valeurs.find((x) => x.champ_id === c.id);
    if (!v) continue;
    const brut = v.valeur_texte ?? (v.valeur_num !== null ? `${nombre.format(v.valeur_num)}${c.unite ? ` ${c.unite}` : c.type === "echelle" ? "/10" : ""}` : null);
    if (brut === null) continue;
    const libelle = libelleChamp(c, jours).replace(/\s*\?$/, "");
    parties.push(`${libelle} : ${masquer(brut).slice(0, 300)}${v.precision ? ` (${masquer(v.precision).slice(0, 200)})` : ""}`);
  }
  return parties.join(" ; ");
}

async function suiviCliente(admin: SupabaseClient, f: Fiche, semaines: number, auj: string): Promise<string> {
  const masquer = (t: string | null | undefined) => pseudonymiser(t, noms(f));
  const depuis = ajouterJours(auj, -7 * semaines);
  const [{ data: besoins }, champs, bilans, journal, { data: seances }, { data: retours }] = await Promise.all([
    admin.from("besoins_clientes").select("sexe, date_naissance, taille_cm, poids_kg, poids_objectif_kg, objectif, kcal_objectif, pct_proteines, pct_glucides, pct_lipides").eq("cliente_id", f.id).maybeSingle(),
    chargerChamps(admin, true),
    chargerBilans(admin, f.id),
    lireJournal(admin, f.id),
    admin.from("seances_faites").select("seance_nom, faite_le, duree_minutes, ressenti, commentaire").eq("cliente_id", f.id).gte("faite_le", `${depuis}T00:00:00Z`).order("faite_le", { ascending: false }).limit(60),
    admin.from("retours_bilan").select("bilan_id, contenu, created_at"),
  ]);
  const lignes = [`CLIENTE ${f.code_anonyme} · suivi des ${semaines} dernières semaines`];
  const profil = [
    f.statut === "terminee" ? "suivi terminé" : semaineDe(f, auj) ? `semaine ${semaineDe(f, auj)} du suivi` : null,
    f.date_fin ? `fin du suivi ${joursEntre(auj, f.date_fin) >= 0 ? `dans ${joursEntre(auj, f.date_fin)} j` : ilYa(f.date_fin, auj)}` : null,
    `bilan tous les ${f.frequence_bilan_jours} j`,
    f.suivi_sport === false ? "sans suivi sport" : "avec suivi sport",
    f.mode_sans_chiffres ? "MODE SANS CHIFFRES : ne jamais lui parler de poids ni de mesures" : null,
  ].filter(Boolean);
  lignes.push(`Profil : ${profil.join(" · ")}`);
  if (besoins) {
    const b = besoins as Record<string, unknown>;
    const age = b.date_naissance ? ageEn(String(b.date_naissance), auj) : null;
    lignes.push(
      `Besoins : ${[
        b.sexe === "homme" ? "homme" : "femme",
        trancheAge(age),
        b.taille_cm ? `${nombre.format(Number(b.taille_cm))} cm` : null,
        b.objectif ? `objectif : ${b.objectif}` : null,
        b.kcal_objectif ? `${b.kcal_objectif} kcal/j visées` : null,
        `répartition P/G/L ${b.pct_proteines}/${b.pct_glucides}/${b.pct_lipides} %`,
      ]
        .filter(Boolean)
        .join(" · ")}`,
    );
  }

  const recents = bilans.filter((b) => b.date_mesure >= depuis);
  lignes.push("", `BILANS ET MESURES (${recents.length})`);
  for (const b of recents) {
    const retour = (retours ?? []).find((r) => r.bilan_id === b.id);
    lignes.push(`- ${b.echeance ? "Bilan" : "Mesure"} ${ilYa(b.date_mesure, auj)}${semaineDe(f, b.date_mesure) ? ` (semaine ${semaineDe(f, b.date_mesure)})` : ""} : ${valeursBilan(b, champs, masquer, f.frequence_bilan_jours) || "—"}`);
    if (b.commentaire) lignes.push(`  Son message : « ${masquer(b.commentaire).slice(0, 600)} »`);
    if (retour) lignes.push(`  Retour de la coach : « ${masquer(retour.contenu as string).slice(0, 600)} »`);
  }

  const jours = (journal ?? []).filter((j) => j.jour >= depuis);
  lignes.push("", `JOURNAL QUOTIDIEN (${jours.length} jours remplis sur ${7 * semaines})`);
  for (const j of jours) {
    const v = [
      !f.mode_sans_chiffres && j.poids !== null ? `poids ${nombre.format(j.poids)} kg` : null,
      !f.mode_sans_chiffres && j.tour_taille !== null ? `tour de taille ${nombre.format(j.tour_taille)} cm` : null,
      j.sommeil !== null ? `sommeil ${nombre.format(j.sommeil)} h` : null,
      j.hydratation !== null ? `eau ${nombre.format(j.hydratation)} L` : null,
      j.pas !== null ? `${j.pas} pas` : null,
      j.trainings !== null ? `${j.trainings} training(s)` : null,
      j.stress !== null ? `stress ${j.stress}/5` : null,
      j.digestion !== null ? `digestion ${j.digestion}/5` : null,
      j.regles ? "règles" : null,
      j.observations ? `« ${masquer(j.observations).slice(0, 200)} »` : null,
    ].filter(Boolean);
    if (v.length) lignes.push(`- ${ilYa(j.jour, auj)} : ${v.join(" · ")}`);
  }
  lignes.push("(stress : 1 = pas de stress … 5 = très stressée ; digestion : 1 = mauvaise … 5 = bonne)");

  if (f.suivi_sport !== false) {
    lignes.push("", `SÉANCES FAITES (${(seances ?? []).length})`);
    for (const s of seances ?? []) {
      lignes.push(
        `- ${ilYa(s.faite_le as string, auj)} : ${s.seance_nom}${s.duree_minutes ? ` · ${s.duree_minutes} min` : ""}${s.ressenti ? ` · ressenti ${s.ressenti}/5` : ""}${s.commentaire ? ` · « ${masquer(s.commentaire as string).slice(0, 200)} »` : ""}`,
      );
    }
  }
  return lignes.join("\n");
}

// ---------------------------------------------------------------- bilan_detaille

async function bilanDetaille(admin: SupabaseClient, f: Fiche, rang: number, auj: string): Promise<string> {
  const [champs, tous] = await Promise.all([chargerChamps(admin, true), chargerBilans(admin, f.id)]);
  const bilans = tous.filter((b) => b.echeance);
  const bilan = bilans[rang - 1];
  if (!bilan) return `La cliente ${f.code_anonyme} n’a pas de bilan n° ${rang} (elle en a ${bilans.length}).`;
  const precedent = bilans[rang] ?? null;
  const texte = texteBilanPourClaude({
    bilan,
    precedent,
    champs,
    jours: f.frequence_bilan_jours,
    dateDebut: f.date_debut,
    identite: noms(f),
    avecPhotos: bilan.photos.length > 0,
  });
  // On garde les données (pas la consigne de rédaction du bouton « Copier pour Claude »).
  const donnees = texte.slice(Math.max(0, texte.indexOf("BILAN")));
  const { data: retour } = await admin.from("retours_bilan").select("contenu").eq("bilan_id", bilan.id).maybeSingle<{ contenu: string }>();
  return [
    `CLIENTE ${f.code_anonyme} · bilan ${rang === 1 ? "le plus récent" : `n° ${rang} en partant du plus récent`}, envoyé ${ilYa(bilan.date_mesure, auj)}${f.mode_sans_chiffres ? " · MODE SANS CHIFFRES : ne pas parler de poids ni de mesures" : ""}`,
    pseudonymiser(donnees, noms(f)),
    "",
    retour ? `RETOUR DÉJÀ ENVOYÉ PAR LA COACH\n${pseudonymiser(retour.contenu, noms(f))}` : "Pas encore de retour de la coach sur ce bilan.",
    "",
    "Dans un message à la cliente, écris « [prénom] » à la place de son prénom : la coach le remplacera.",
  ].join("\n");
}

// ---------------------------------------------------------------- programme_sportif

async function programmeSportif(admin: SupabaseClient, f: Fiche, auj: string): Promise<string> {
  if (f.suivi_sport === false) return `La cliente ${f.code_anonyme} n’a pas de suivi sport dans sa formule.`;
  const [{ data: programme }, { data: seances }, { data: charges }] = await Promise.all([
    admin.from("programmes_sportifs").select("titre, contenu, publie_le").eq("cliente_id", f.id).eq("publie", true).maybeSingle(),
    admin.from("seances_faites").select("seance_nom, faite_le, duree_minutes, ressenti, commentaire").eq("cliente_id", f.id).order("faite_le", { ascending: false }).limit(30),
    admin.from("charges_series").select("exercice_nom, serie, charge_kg, faite_le").eq("cliente_id", f.id).order("faite_le", { ascending: false }).limit(400),
  ]);
  const masquer = (t: string | null | undefined) => pseudonymiser(t, noms(f));
  const lignes = [`CLIENTE ${f.code_anonyme} · programme sportif`];
  if (!programme) lignes.push("Aucun programme en ligne pour le moment.");
  else {
    const p = lireProgramme(programme.contenu);
    lignes.push(`« ${programme.titre} »${programme.publie_le ? `, en ligne depuis ${ilYa(programme.publie_le as string, auj)}` : ""}`);
    const infos = [p.duree, p.frequence].filter(Boolean);
    if (infos.length) lignes.push(infos.join(" · "));
    if (p.conseils) lignes.push(`Conseils : ${masquer(p.conseils)}`);
    p.seances.forEach((s, i) => {
      lignes.push("", `SÉANCE ${i + 1} : ${s.nom}${s.duree ? ` (${s.duree})` : ""}`);
      if (s.echauffement) lignes.push(`Échauffement : ${s.echauffement}`);
      for (const b of s.blocs) {
        lignes.push(`${b.titre ?? "Bloc"}${b.format ? ` — ${b.format}` : ""}`);
        for (const e of b.exercices) {
          const details = [volume(e), e.charge, e.repos ? `repos ${e.repos}` : null, e.tempo ? `tempo ${e.tempo}` : null, e.consignes].filter(Boolean);
          lignes.push(`  - ${e.nom}${details.length ? ` : ${details.join(" · ")}` : ""}`);
        }
      }
      if (s.retour_au_calme) lignes.push(`Retour au calme : ${s.retour_au_calme}`);
      if (s.notes) lignes.push(`Notes : ${masquer(s.notes)}`);
    });
  }
  lignes.push("", `SÉANCES FAITES (${(seances ?? []).length} dernières)`);
  for (const s of seances ?? []) {
    lignes.push(`- ${ilYa(s.faite_le as string, auj)} : ${s.seance_nom}${s.duree_minutes ? ` · ${s.duree_minutes} min` : ""}${s.ressenti ? ` · ressenti ${s.ressenti}/5` : ""}${s.commentaire ? ` · « ${masquer(s.commentaire as string).slice(0, 200)} »` : ""}`);
  }
  // Charges : par exercice, la meilleure charge de chaque séance (les plus récentes d'abord).
  const parExercice = new Map<string, { jour: string; kg: number }[]>();
  for (const c of charges ?? []) {
    const jour = String(c.faite_le).slice(0, 10);
    const liste = parExercice.get(c.exercice_nom as string) ?? [];
    const meme = liste.find((x) => x.jour === jour);
    if (meme) meme.kg = Math.max(meme.kg, Number(c.charge_kg));
    else if (liste.length < 6) liste.push({ jour, kg: Number(c.charge_kg) });
    parExercice.set(c.exercice_nom as string, liste);
  }
  if (parExercice.size) {
    lignes.push("", "CHARGES NOTÉES (charge max par séance, de la plus récente à la plus ancienne)");
    for (const [nom, liste] of parExercice) lignes.push(`- ${nom} : ${liste.map((x) => `${nombre.format(x.kg)} kg (${ilYa(x.jour, auj)})`).join(" → ")}`);
  }
  return lignes.join("\n");
}

// ---------------------------------------------------------------- plan_alimentaire

async function planAlimentaire(admin: SupabaseClient, f: Fiche, auj: string): Promise<string> {
  const [{ data: plan }, { data: besoins }, { data: exclusions }] = await Promise.all([
    admin.from("plans_alimentaires").select("titre, contenu, recommandations, publie_le").eq("cliente_id", f.id).eq("publie", true).maybeSingle(),
    admin.from("besoins_clientes").select("kcal_objectif, pct_proteines, pct_glucides, pct_lipides, fibres_g, objectif").eq("cliente_id", f.id).maybeSingle(),
    admin.from("exclusions").select("categories_aliment(nom), aliments(nom)").eq("cliente_id", f.id),
  ]);
  const masquer = (t: string | null | undefined) => pseudonymiser(t, noms(f));
  const lignes = [`CLIENTE ${f.code_anonyme} · plan alimentaire`];
  if (besoins) {
    const b = besoins as Record<string, unknown>;
    lignes.push(`Objectifs : ${[b.objectif ? String(b.objectif) : null, b.kcal_objectif ? `${b.kcal_objectif} kcal/j` : null, `P/G/L ${b.pct_proteines}/${b.pct_glucides}/${b.pct_lipides} %`, b.fibres_g ? `${b.fibres_g} g de fibres` : null].filter(Boolean).join(" · ")}`);
  }
  type Nom = { nom: string } | { nom: string }[] | null;
  const exclus = (exclusions ?? []).map((e) => un(e.categories_aliment as unknown as Nom)?.nom ?? un(e.aliments as unknown as Nom)?.nom).filter(Boolean);
  lignes.push(`Exclusions : ${exclus.length ? exclus.join(", ") : "aucune"}`);
  if (!plan) {
    lignes.push("", "Aucun plan alimentaire en ligne pour le moment.");
    return lignes.join("\n");
  }
  const contenu = plan.contenu as ContenuPlan;
  lignes.push("", `« ${plan.titre} »${plan.publie_le ? `, en ligne depuis ${ilYa(plan.publie_le as string, auj)}` : ""}`);
  if (contenu.objectifs) lignes.push(`Objectifs du plan : ${contenu.objectifs.kcal} kcal · P ${contenu.objectifs.proteines} g · G ${contenu.objectifs.glucides} g · L ${contenu.objectifs.lipides} g`);
  for (const r of contenu.repas ?? []) {
    if (!r.lignes?.length && !r.note) continue;
    lignes.push("", `${r.libelle.toUpperCase()}${r.heure ? ` (${r.heure})` : ""}`);
    for (const l of r.lignes ?? []) {
      const alt = l.alternatives?.length ? ` — ou : ${l.alternatives.map((a) => texteChoix(a)).join(" / ")}` : "";
      lignes.push(`- ${texteChoix(l.principal)}${alt}`);
    }
    if (r.note) lignes.push(`  Note : ${masquer(r.note)}`);
  }
  if (plan.recommandations) lignes.push("", "RECOMMANDATIONS", masquer(plan.recommandations as string));
  return lignes.join("\n");
}

// ---------------------------------------------------------------- Appel d'un outil

/** Exécute un outil et renvoie son texte (ou un message d'erreur lisible par Claude). */
export async function executerOutil(admin: SupabaseClient, nom: NomOutil, args: Record<string, unknown>, auj: string): Promise<{ texte: string; erreur?: boolean }> {
  if (nom === "vue_ensemble") return { texte: await vueEnsemble(admin, auj) };
  const code = String(args.code ?? "").trim().toUpperCase();
  if (!/^C[0-9A-F]{6}$/.test(code)) return { texte: "Donne le code de la cliente (ex. C7F3A2) : voir vue_ensemble.", erreur: true };
  const f = await ficheParCode(admin, code);
  if (!f) return { texte: INCONNUE(code), erreur: true };
  const entier = (v: unknown, def: number, min: number, max: number) => {
    const n = Math.round(Number(v ?? def));
    return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : def;
  };
  if (nom === "suivi_cliente") return { texte: await suiviCliente(admin, f, entier(args.semaines, 6, 1, 26), auj) };
  if (nom === "bilan_detaille") return { texte: await bilanDetaille(admin, f, entier(args.rang, 1, 1, 30), auj) };
  if (nom === "programme_sportif") return { texte: await programmeSportif(admin, f, auj) };
  return { texte: await planAlimentaire(admin, f, auj) };
}
