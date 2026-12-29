import Link from "next/link";
import type { ReactNode } from "react";
import {
  IconeCadenas,
  IconeCalendrier,
  IconeExterne,
  IconeFleche,
  IconeFormation,
  IconeNutrition,
  IconeRecettes,
  IconeRessources,
  IconeSport,
  IconeVideo,
} from "@/components/icones";
import { cx } from "@/components/ui";
import { exigerCliente } from "@/lib/auth";
import { ajouterJours, aujourdhuiParis, bilanAvecPhotos, echeanceOuverte, formaterDate } from "@/lib/bilan";
import { CarteInstallation } from "@/components/pwa";
import { accesCommunaute } from "@/lib/communaute-serveur";
import { lireMonPaiement, lireSuiviSport } from "@/lib/paiements-serveur";
import { mensualiteASignaler } from "@/components/mon-paiement";
import { journalActif } from "@/lib/journal-serveur";
import { AnnoncesAccueil } from "@/components/annonces";
import { MarquerMessagesLus } from "@/components/messages-lus";
import { encouragementDuJour } from "@/lib/encouragements";
import { detecterVictoires } from "@/lib/victoires";
import { chargerDonneesVictoires } from "@/lib/victoires-serveur";
import { CarteVictoires } from "@/components/victoires";
import { recapRecent } from "@/lib/recap-semaine";
import { bilanFinVisible } from "@/lib/bilan-fin";
import { CarteQuestionnaireFin } from "@/components/carte-questionnaire-fin";
import { CarteReponsesJournal } from "@/components/carte-reponses-journal";
import { CarteAvecCindy } from "@/components/lien/avec-cindy";
import { heureParis, journalFige } from "@/lib/journal";
import { EnTete } from "./composants";
import { etatDefi, texteProgression, typeDefi } from "@/lib/defis";
import { defisDeLaCliente } from "@/lib/defis-serveur";
import { Jauge } from "./defis/participation";
import { CarteFetes } from "@/components/fetes/module-fetes";
import { motDuJourFetes, saisonAffichee } from "@/lib/fetes";

export default async function PageAccueil() {
  const { supabase, profil, fiche, reglages } = await exigerCliente();
  const { data: nonVus } = await supabase
    .from("plans")
    .select("type")
    .eq("actif", true)
    .is("vu_le", null);
  const nouveau = (type: string) => (nonVus ?? []).some((p) => p.type === type);
  const auj = aujourdhuiParis();
  const ouverte =
    fiche.statut === "active"
      ? echeanceOuverte(fiche.date_debut, fiche.frequence_bilan_jours, reglages.fenetre_bilan_jours, auj)
      : null;
  const [{ data: dejaEnvoye }, { data: retoursNonLus }, { data: rouverts }] = await Promise.all([
    ouverte
      ? supabase.from("bilans").select("id").eq("echeance", ouverte.echeance).maybeSingle()
      : Promise.resolve({ data: null }),
    supabase.from("retours_bilan").select("bilan_id").is("lu_le", null).limit(1),
    // Bilan rouvert par la coach, à compléter (rien avant la mise à jour 0048).
    supabase
      .from("bilans")
      .select("id, date_mesure, rouvert_mot")
      .eq("cliente_id", fiche.id)
      .not("rouvert_le", "is", null)
      .is("complete_le", null)
      .order("date_mesure", { ascending: false })
      .limit(1)
      .returns<{ id: string; date_mesure: string; rouvert_mot: string | null }[]>(),
  ]);
  const aCompleter = rouverts?.[0] ?? null;
  const bilanAFaire = ouverte && !dejaEnvoye ? ouverte : null;
  const retourNonLu = retoursNonLus?.[0]?.bilan_id as string | undefined;
  const formationOuverte = fiche.acces_formation && Boolean(reglages.lien_formation);
  const [communaute, sport, monPaiement, donneesVictoires] = await Promise.all([
    carteCommunaute(supabase, profil.id),
    lireSuiviSport(supabase, profil.id),
    lireMonPaiement(supabase),
    chargerDonneesVictoires(supabase, auj, profil.id),
  ]);
  // Victoires hors balance des 7 derniers jours (jamais le poids ; sans nombre en mode sans chiffres).
  const mesDonnees = donneesVictoires.get(profil.id);
  const victoires = mesDonnees
    ? detecterVictoires({ ...mesDonnees, prenom: profil.prenom, sansChiffres: fiche.mode_sans_chiffres }, auj).map(({ cle, emoji, titre }) => ({ cle, emoji, titre }))
    : [];
  const mensualite = mensualiteASignaler(monPaiement, auj);
  // Journal du jour (rien avant la mise à jour 0013 ou s'il est désactivé pour elle).
  const [avecJournal, { data: journeeDuJour, error: sansJournal }] = await Promise.all([
    journalActif(supabase, profil.id),
    supabase.from("journal_quotidien").select("jour").eq("cliente_id", profil.id).eq("jour", auj).maybeSingle(),
  ]);
  const rappelJournal = avecJournal && !sansJournal && !journeeDuJour && !journalFige(fiche, auj);
  // Compléments du jour (0035) : rien avant la mise à jour ou sans compléments.
  const [{ data: complements }, { data: complementsPris }] = await Promise.all([
    supabase.from("complements").select("id").eq("actif", true),
    supabase.from("complements_pris").select("complement_id").eq("jour", auj),
  ]);
  const nbComplements = complements?.length ?? 0;
  const resteComplements = nbComplements - (complementsPris ?? []).filter((p) => (complements ?? []).some((c) => c.id === p.complement_id)).length;
  // Séances express (0040) : la RLS ne compte que celles publiées pour elle, si elle y a accès.
  const { count: nbExpress } = await supabase.from("seances_express").select("id", { count: "exact", head: true });
  // Défi du mois en cours (0042) : le premier, avec sa progression si elle participe.
  // Sinon, le prochain qui commence bientôt (pour qu'elle le voie venir).
  const tousDefis = await defisDeLaCliente(supabase, profil.id, auj);
  const defi = tousDefis.find((d) => etatDefi(d, auj) === "en_cours") ?? tousDefis.find((d) => etatDefi(d, auj) === "a_venir") ?? null;
  const defiAVenir = defi !== null && etatDefi(defi, auj) === "a_venir";
  const defiReussi = Boolean(defi?.participation?.reussi_le || defi?.progression?.reussi);
  // Récap de la semaine : carte du dimanche 18 h au mardi soir (pour les clientes en cours de suivi).
  const recapPret = fiche.statut === "active" && recapRecent(auj, heureParis(new Date())) !== null;
  const { data: annonces } = await supabase.from("annonces").select("id, texte, lien").gt("expire_le", new Date().toISOString()).order("cree_le", { ascending: false });
  // Petits mots envoyés par Cindy à elle seule ces 14 derniers jours (rien avant la mise à jour 0023).
  const { data: mots } = await supabase
    .from("messages_cliente")
    .select("id, texte, lu_le")
    .eq("statut", "envoye")
    .gte("cree_le", `${ajouterJours(auj, -14)}T00:00:00Z`)
    .order("cree_le", { ascending: false })
    .limit(3);
  const nonLus = (mots ?? []).filter((m) => !m.lu_le).map((m) => m.id as string);

  return (
    <>
      <EnTete
        titre={
          <>
            Bonjour <span className="text-accent">{profil.prenom || "toi"}</span>
          </>
        }
        sousTitre={
          <span className="font-main text-[24px] leading-tight text-caramel-texte">
            {encouragementDuJour(auj)}
          </span>
        }
      />

      <div className="flex flex-col gap-4 px-5 pt-4">
        {/* Spécial fêtes : du 20 décembre au 2 janvier, chaque année. */}
        {saisonAffichee(auj) !== null && <CarteFetes href="/fetes" mot={motDuJourFetes(auj)} />}
        <AnnoncesAccueil
          annonces={[...(mots ?? []).map((m) => ({ id: `m-${m.id}`, texte: m.texte as string, lien: null })), ...(annonces ?? [])]}
        />
        <MarquerMessagesLus ids={nonLus} />
        <CarteVictoires victoires={victoires} />

        {retourNonLu && (
          <Link
            href={`/suivi/${retourNonLu}`}
            className="flex items-center gap-4 rounded-carte bg-chocolat p-4 text-creme apparition"
          >
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-carte-sombre font-main text-xl text-caramel-clair">
              C
            </span>
            <span className="flex flex-1 flex-col">
              <span className="font-medium">J’ai répondu à ton bilan</span>
              <span className="text-[14px] text-texte-clair">Touche pour lire son message 💛</span>
            </span>
            <IconeFleche className="size-5 shrink-0" />
          </Link>
        )}

        {aCompleter && (
          <Link href={`/suivi/${aCompleter.id}/modifier`} className="flex items-center gap-4 rounded-carte bg-accent-pale p-4 apparition">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-blanc-casse text-xl" aria-hidden>
              📝
            </span>
            <span className="flex flex-1 flex-col">
              <span className="font-medium">J’ai rouvert ton bilan du {formaterDate(aCompleter.date_mesure, { year: undefined })}</span>
              <span className="text-[14px] text-texte-2">{aCompleter.rouvert_mot ?? "Complète-le, puis renvoie-le-moi 💛"}</span>
            </span>
            <IconeFleche className="size-5 shrink-0" />
          </Link>
        )}

        {bilanAFaire && (
          <Link href="/suivi/bilan" className="flex items-center gap-4 rounded-carte bg-accent-pale p-4 apparition">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-blanc-casse">
              <IconeCalendrier className="size-5" />
            </span>
            <span className="flex flex-1 flex-col">
              <span className="font-medium">
                {bilanAFaire.statut === "ouverte" ? "Ton bilan est ouvert" : "Ton bilan t’attend"}
                {bilanAvecPhotos(fiche.date_debut, fiche.frequence_bilan_jours, bilanAFaire.echeance) && " · avec tes photos 📸"}
              </span>
              <span className="text-[14px] text-texte-2">
                {bilanAFaire.statut === "ouverte"
                  ? `Pour le ${formaterDate(bilanAFaire.echeance, { year: undefined })} · quelques minutes suffisent.`
                  : "Il est encore temps de l’envoyer."}
              </span>
            </span>
            <IconeFleche className="size-5 shrink-0" />
          </Link>
        )}

        <CarteAvecCindy supabase={supabase} aujourdhui={auj} href="/avec-cindy" />

        {bilanFinVisible(fiche, auj) && (
          <Link href="/bilan-de-fin" className="flex items-center gap-4 rounded-carte bg-chocolat p-4 text-creme apparition">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-carte-sombre text-xl" aria-hidden>
              🎓
            </span>
            <span className="flex flex-1 flex-col">
              <span className="font-medium">Ton bilan de fin de suivi est prêt</span>
              <span className="text-[14px] text-texte-clair">Ta transformation, à garder et à télécharger 💛</span>
            </span>
            <IconeFleche className="size-5 shrink-0" />
          </Link>
        )}

        <CarteReponsesJournal supabase={supabase} clienteId={profil.id} />
        <CarteQuestionnaireFin supabase={supabase} clienteId={profil.id} />

        {recapPret && (
          <Link href="/suivi/recap" className="flex items-center gap-4 rounded-carte bg-sable p-4 apparition">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-blanc-casse text-xl" aria-hidden>
              🌿
            </span>
            <span className="flex flex-1 flex-col">
              <span className="font-medium">Ton récap de la semaine est prêt</span>
              <span className="text-[14px] text-texte-2">Séances, sommeil, pas, eau, et un petit mot 💛</span>
            </span>
            <IconeFleche className="size-5 shrink-0 text-texte-2" />
          </Link>
        )}

        {rappelJournal && (
          <Link href="/suivi/journal" className="flex items-center gap-4 rounded-carte bg-blanc-casse p-4 shadow-douce apparition">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-accent-pale text-xl" aria-hidden>
              📒
            </span>
            <span className="flex flex-1 flex-col">
              <span className="font-medium">Mon journal du jour</span>
              <span className="text-[14px] text-texte-2">Sommeil, eau, pas, ressenti : 1 minute 💛</span>
            </span>
            <IconeFleche className="size-5 shrink-0 text-texte-2" />
          </Link>
        )}

        {defi && (
          <Link href="/defis" className="flex flex-col gap-3 rounded-carte bg-blanc-casse p-4 shadow-douce apparition">
            <span className="flex items-center gap-4">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-accent-pale text-xl" aria-hidden>
                {defiReussi ? "🏆" : typeDefi(defi.type).emoji}
              </span>
              <span className="flex flex-1 flex-col">
                <span className="text-[12px] font-medium uppercase tracking-[0.12em] text-caramel-texte">Défi du mois</span>
                <span className="font-medium leading-snug">{defi.titre}</span>
                <span className="text-[14px] text-texte-2">
                  {defiAVenir
                    ? `Il commence le ${formaterDate(defi.debut, { year: undefined })} : prépare-toi 💪`
                    : !defi.participation
                    ? "Tu le relèves avec moi ? 💪"
                    : defi.progression
                      ? texteProgression(defi.type, { ...defi.progression, reussi: defiReussi }, fiche.mode_sans_chiffres)
                      : "Tu participes 💪"}
                </span>
              </span>
              <IconeFleche className="size-5 shrink-0 text-texte-2" />
            </span>
            {defi.participation && defi.progression && <Jauge part={defiReussi ? 1 : (defi.progression.reussites ?? 0) / defi.progression.objectif} />}
          </Link>
        )}

        {nbComplements > 0 && (
          <Link href="/complements" className="flex items-center gap-4 rounded-carte bg-blanc-casse p-4 shadow-douce apparition">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-sable text-xl" aria-hidden>
              🌿
            </span>
            <span className="flex flex-1 flex-col">
              <span className="font-medium">Mes compléments</span>
              <span className="text-[14px] text-texte-2">
                {resteComplements > 0 ? `${resteComplements} à prendre aujourd’hui` : "Tout est pris aujourd’hui ✓"}
              </span>
            </span>
            <IconeFleche className="size-5 shrink-0 text-texte-2" />
          </Link>
        )}

        {mensualite && (
          <Link href="/profil" className="flex items-center gap-4 rounded-carte bg-blanc-casse p-4 shadow-douce apparition">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-sable text-xl" aria-hidden>
              💳
            </span>
            <span className="flex flex-1 flex-col">
              <span className="font-medium">{mensualite.titre}</span>
              <span className="text-[14px] text-texte-2">{mensualite.texte}</span>
            </span>
            <IconeFleche className="size-5 shrink-0 text-texte-2" />
          </Link>
        )}

        <CarteInstallation />

        <div className="grid grid-cols-2 gap-3">
          <Tuile
            href="/nutrition"
            icone={<IconeNutrition className="size-6" />}
            titre="Mon plan alimentaire"
            nouveau={nouveau("nutrition")}
          />
          {sport ? (
            <Tuile
              href="/sport"
              icone={<IconeSport className="size-6" />}
              titre="Mon programme sportif"
              nouveau={nouveau("sport")}
            />
          ) : (
            <Tuile href="/ressources" icone={<IconeRessources className="size-6" />} titre="Ressources" />
          )}
        </div>

        {/* Sans suivi sport : pas d'onglet Sport, alors les séances express ont leur vraie carte. */}
        {(nbExpress ?? 0) > 0 && !sport && (
          <Link href="/seances-express" className="flex items-center gap-4 rounded-carte bg-blanc-casse p-4 shadow-douce apparition">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-accent-pale text-xl" aria-hidden>
              ⚡
            </span>
            <span className="flex flex-1 flex-col">
              <span className="font-medium">Séances express</span>
              <span className="text-[14px] text-texte-2">Des petites séances guidées de 5 à 30 min, à faire chez toi 💪</span>
            </span>
            <IconeFleche className="size-5 shrink-0 text-texte-2" />
          </Link>
        )}

        {(nbExpress ?? 0) > 0 && sport && (
          <Link href="/seances-express" className="flex items-center justify-between gap-3 rounded-carte border border-dashed border-caramel-clair px-4 py-3 text-[14.5px] apparition">
            <span>
              <span className="font-medium">Pas le temps aujourd’hui ?</span>{" "}
              <span className="text-texte-2">Une séance express de 5 à 30 min ⚡</span>
            </span>
            <IconeFleche className="size-4 shrink-0 text-texte-2" />
          </Link>
        )}

        <Link
          href="/recettes"
          className="group relative overflow-hidden rounded-bloc bg-chocolat p-6 text-creme apparition"
        >
          <span
            aria-hidden
            className="absolute -right-10 -top-10 size-40 rounded-full bg-accent/30 blur-2xl"
          />
          <span className="relative flex flex-col gap-3">
            <span className="text-[12px] font-medium uppercase tracking-[0.14em] text-caramel-clair">
              Recettes plaisir
            </span>
            <span className="font-titre text-[24px] font-bold leading-tight">
              Envie de changer de repas ?
            </span>
            <span className="text-[15px] text-texte-clair">
              Des recettes gourmandes, déjà adaptées à ton plan.
            </span>
            <span className="mt-1 inline-flex items-center gap-2 text-[15px] font-medium text-white">
              <IconeRecettes className="size-5" /> Découvrir
              <IconeFleche className="size-4 transition-transform group-hover:translate-x-1" />
            </span>
          </span>
        </Link>

        {communaute && (
          <Link
            href="/communaute"
            className="flex items-center gap-4 rounded-carte bg-blanc-casse p-4 shadow-douce apparition"
          >
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-accent-pale text-xl" aria-hidden>
              💬
            </span>
            <span className="flex flex-1 flex-col">
              <span className="font-titre text-[17px] font-bold">La communauté</span>
              <span className="text-[14px] text-texte-2">{communaute.texte}</span>
            </span>
            {communaute.nonLus > 0 && (
              <span className="rounded-full bg-accent px-2.5 py-1 text-[12px] font-medium text-white tabular-nums">
                {communaute.nonLus > 99 ? "99+" : communaute.nonLus}
              </span>
            )}
            <IconeFleche className="size-5 shrink-0 text-texte-2" />
          </Link>
        )}

        {sport && (
          <div className="grid grid-cols-2 gap-3">
            <Tuile href="/sport/videos" icone={<IconeVideo className="size-6" />} titre="Vidéos d’exercices" />
            <Tuile href="/ressources" icone={<IconeRessources className="size-6" />} titre="Ressources" />
          </div>
        )}

        {formationOuverte ? (
          <a
            href={reglages.lien_formation!}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-4 rounded-carte bg-blanc-casse p-5 shadow-douce apparition"
          >
            <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-sable">
              <IconeFormation className="size-6" />
            </span>
            <span className="flex flex-1 flex-col">
              <span className="font-titre text-lg font-bold">Ma formation</span>
              <span className="text-[14px] text-texte-2">Fitw_cindy Academy, sur Notion</span>
            </span>
            <IconeExterne className="size-5 text-texte-2" />
          </a>
        ) : (
          <div className="flex items-start gap-4 rounded-carte border border-dashed border-caramel-clair bg-blanc-casse/60 p-5 apparition">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-sable/70 text-texte-2">
              <IconeCadenas className="size-5" />
            </span>
            <span className="flex flex-col gap-1">
              <span className="font-titre text-lg font-bold">Ma formation</span>
              <span className="text-[14px] text-texte-2">{reglages.message_formation}</span>
              {reglages.lien_contact && (
                <a
                  href={reglages.lien_contact}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1 text-[14px] font-medium text-accent underline underline-offset-4"
                >
                  En parler avec moi
                </a>
              )}
            </span>
          </div>
        )}
      </div>
    </>
  );
}

/** Carte « Communauté » de l'accueil (rien si elle est fermée, si la cliente a été retirée ou avant la mise à jour 0009). */
async function carteCommunaute(supabase: Parameters<typeof accesCommunaute>[0], moi: string) {
  const acces = await accesCommunaute(supabase, moi);
  if (!acces) return null;
  if (!acces.membre) return { nonLus: 0, texte: "Échange avec mes autres clientes" };
  const n = acces.nonLus;
  return { nonLus: n, texte: n === 0 ? "Pas de nouveau message" : n === 1 ? "1 nouveau message" : `${n > 99 ? "99+" : n} nouveaux messages` };
}

function Tuile({
  href,
  icone,
  titre,
  nouveau,
}: {
  href: string;
  icone: ReactNode;
  titre: string;
  nouveau?: boolean;
}) {
  return (
    <Link
      href={href}
      className={cx(
        "flex min-h-32 flex-col justify-between gap-4 rounded-carte bg-blanc-casse p-4 shadow-douce apparition",
        "transition-transform active:scale-[0.98]",
      )}
    >
      <span className="flex items-start justify-between gap-2">
        <span className="flex size-11 items-center justify-center rounded-full bg-accent-pale text-chocolat">
          {icone}
        </span>
        {nouveau && (
          <span className="rounded-full bg-accent px-2.5 py-1 text-[11.5px] font-medium text-white">
            Nouveau
          </span>
        )}
      </span>
      <span className="font-titre text-[17px] font-bold leading-snug">{titre}</span>
    </Link>
  );
}
