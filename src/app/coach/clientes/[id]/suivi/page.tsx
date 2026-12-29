import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { IconePlus, IconeRetour } from "@/components/icones";
import { Carte, LienBouton, Surtitre, classesBouton, cx } from "@/components/ui";
import { VueSuivi } from "@/components/suivi/vue-suivi";
import { exigerCoach } from "@/lib/auth";
import { aujourdhuiParis, bilanAvecPhotos, formaterDate, prochainBilan } from "@/lib/bilan";
import { chargerBilans, chargerChamps, urlsPhotos } from "@/lib/suivi";
import { COLONNES_FICHE } from "@/lib/types";
import type { ClienteListe } from "../../../donnees";
import { VueJournal } from "@/components/journal/vue-journal";
import { lireJournal, lireReponsesJournal } from "@/lib/journal-serveur";
import { ReponseObservation } from "./observations";
import { ajouterJours } from "@/lib/bilan";
import { LIBELLE_PHASE, libelleSymptome, situationCycle } from "@/lib/cycle";
import { lireCycle, lireSymptomesJournal } from "@/lib/cycle-serveur";

export const metadata: Metadata = { title: "Suivi" };
const jourObservation = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });

/** Les 10 plus récentes à plat, les autres repliées. */
function ListeObservations({ plusAnciennes, nombre, children }: { plusAnciennes: boolean; nombre: number; children: React.ReactNode }) {
  const liste = <ul className="flex flex-col gap-3">{children}</ul>;
  if (!plusAnciennes) return liste;
  return (
    <details className="flex flex-col gap-3">
      <summary className="cursor-pointer text-[14px] underline underline-offset-4">Voir les {nombre} plus anciennes</summary>
      <div className="pt-3">{liste}</div>
    </details>
  );
}
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Vue = "semaines" | "bilans" | "evolution" | "photos" | "cycle";

export default async function PageSuiviCoach({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ vue?: string }>;
}) {
  const { id } = await params;
  const { vue: vueDemandee } = await searchParams;
  if (!UUID.test(id)) notFound();
  const { supabase } = await exigerCoach();
  const { data: c } = await supabase
    .from("clientes")
    .select(`${COLONNES_FICHE}, profils!inner(prenom, nom, email)`)
    .eq("id", id)
    .maybeSingle<ClienteListe>();
  if (!c) notFound();

  const [champsTous, bilans] = await Promise.all([chargerChamps(supabase, true), chargerBilans(supabase, id)]);
  const champs = champsTous.filter((ch) => ch.actif || bilans.some((b) => b.valeurs.some((v) => v.champ_id === ch.id)));
  const urls = await urlsPhotos(supabase, bilans.flatMap((b) => b.photos.map((p) => p.fichier_path)));
  const [journal, reponsesJournal] = await Promise.all([lireJournal(supabase, id), lireReponsesJournal(supabase, id)]);
  const reponseDu = new Map(reponsesJournal.map((x) => [x.jour, x]));
  const observations = (journal ?? []).filter((e) => e.observations?.trim());
  const aujJ = aujourdhuiParis();
  const debutJournal = c.date_debut && c.date_debut <= aujJ ? c.date_debut : (journal?.at(-1)?.jour ?? aujJ);
  // Cycle / périménopause (choisi par la cliente) : données sensibles, visibles seulement par elle et toi.
  const cycle = await lireCycle(supabase, id);
  const situation = cycle?.mode === "cycle" && journal ? situationCycle(journal.filter((e) => e.regles).map((e) => e.jour), aujJ, cycle.duree) : null;
  const symptomes14 = cycle?.mode === "perimenopause" ? await lireSymptomesJournal(supabase, id, ajouterJours(aujJ, -13)) : null;
  const compteSymptomes = new Map<string, number>();
  for (const liste of symptomes14?.values() ?? []) for (const x of liste) compteSymptomes.set(x, (compteSymptomes.get(x) ?? 0) + 1);
  const photos = bilans.flatMap((b) =>
    b.photos.flatMap((p) => (urls.get(p.fichier_path) ? [{ angle: p.angle, date: b.date_mesure, url: urls.get(p.fichier_path)! }] : [])),
  );
  const prochain = c.statut === "active" ? prochainBilan(c.date_debut, c.frequence_bilan_jours, aujourdhuiParis()) : null;
  const derniereVisite = c.derniere_visite
    ? new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeZone: "Europe/Paris" }).format(new Date(c.derniere_visite))
    : null;

  const aTraiter = bilans.filter((b) => b.echeance && !b.retour).length;
  const avecCycle = Boolean(cycle && cycle.mode !== "aucun");
  // L'ordre des onglets : ce que tu regardes le plus souvent d'abord.
  const onglets: { cle: Vue; label: string; detail?: string }[] = [
    ...(journal ? [{ cle: "semaines" as const, label: "Semaine par semaine" }] : []),
    { cle: "bilans", label: "Bilans", detail: aTraiter ? `${aTraiter} à traiter` : bilans.length ? String(bilans.length) : undefined },
    { cle: "evolution", label: "Évolution" },
    { cle: "photos", label: "Photos", detail: photos.length ? String(photos.length) : undefined },
    ...(avecCycle ? [{ cle: "cycle" as const, label: cycle!.mode === "cycle" ? "Cycle" : "Périménopause" }] : []),
  ];
  const vue: Vue = onglets.some((o) => o.cle === vueDemandee) ? (vueDemandee as Vue) : onglets[0].cle;
  const lienVue = (v: Vue) => (v === onglets[0].cle ? `/coach/clientes/${id}/suivi` : `/coach/clientes/${id}/suivi?vue=${v}`);
  const vueBilans = (sections: ("evolution" | "photos" | "historique")[]) => (
    <VueSuivi
      champs={champs}
      bilans={bilans}
      photos={photos}
      masquerPoids={c.masquer_graph_poids}
      sansChiffres={false}
      lienBilan="/coach/bilans/"
      jours={c.frequence_bilan_jours}
      vueCoach
      sections={sections}
    />
  );

  return (
    <div className="flex flex-col gap-6">
      <Link href={`/coach/clientes/${id}`} className="inline-flex items-center gap-1 text-[14px] text-texte-2">
        <IconeRetour className="size-4" /> Fiche de {c.profils.prenom}
      </Link>

      <header className="flex flex-col gap-3">
        <div>
          <Surtitre>Son suivi</Surtitre>
          <h1 className="font-titre text-[32px] font-bold leading-tight">
            {c.profils.prenom} {c.profils.nom}
          </h1>
        </div>
        <dl className="flex flex-wrap gap-2 text-[13.5px]">
          {prochain && (
            <div className="rounded-full bg-blanc-casse px-3.5 py-1.5 shadow-douce">
              <dt className="sr-only">Prochain bilan</dt>
              <dd>
                📅 Prochain bilan : <strong className="font-medium">{formaterDate(prochain, { year: undefined })}</strong>
                {bilanAvecPhotos(c.date_debut, c.frequence_bilan_jours, prochain) ? " · avec photos" : ""}
              </dd>
            </div>
          )}
          <div className="rounded-full bg-blanc-casse px-3.5 py-1.5 shadow-douce">
            <dt className="sr-only">Rythme</dt>
            <dd>Bilan tous les {c.frequence_bilan_jours} jours</dd>
          </div>
          <div className="rounded-full bg-blanc-casse px-3.5 py-1.5 shadow-douce">
            <dt className="sr-only">Dernière visite</dt>
            <dd>{derniereVisite ? `Vue le ${derniereVisite}` : "Jamais connectée"}</dd>
          </div>
        </dl>
        {aTraiter > 0 && vue !== "bilans" && (
          <Link
            href={lienVue("bilans")}
            className="flex w-fit items-center gap-2 rounded-full bg-accent-pale px-4 py-2 text-[14px] font-medium text-chocolat"
          >
            ✉️ {aTraiter === 1 ? "1 bilan attend ton retour" : `${aTraiter} bilans attendent ton retour`} →
          </Link>
        )}
      </header>

      <nav aria-label="Son suivi" className="defilement -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {onglets.map((o) => (
          <Link
            key={o.cle}
            href={lienVue(o.cle)}
            scroll={false}
            aria-current={o.cle === vue ? "page" : undefined}
            className={cx(
              "shrink-0 whitespace-nowrap rounded-full px-4 py-2 text-[14.5px] transition-colors",
              o.cle === vue ? "bg-chocolat text-creme" : "bg-blanc-casse text-chocolat shadow-douce hover:bg-white",
            )}
          >
            {o.label}
            {o.detail && <span className={cx("ml-1.5 text-[12.5px]", o.cle === vue ? "text-creme/80" : "text-texte-2")}>· {o.detail}</span>}
          </Link>
        ))}
      </nav>

      {vue === "semaines" && observations.length > 0 && (
        <Carte id="observations" className="flex scroll-mt-6 flex-col gap-4">
          <div>
            <h2 className="font-titre text-xl font-bold">Ses observations</h2>
            <p className="text-[14px] text-texte-2">
              Ce qu’elle écrit en remplissant sa journée. Réponds-lui ici : elle lit ta réponse sous cette journée, dans son journal.
            </p>
          </div>
          {[observations.slice(0, 10), observations.slice(10)].map((lot, n) =>
            lot.length === 0 ? null : (
              <ListeObservations key={n} plusAnciennes={n === 1} nombre={lot.length}>
                {lot.map((e) => {
                  const rep = reponseDu.get(e.jour);
                  return (
                    <li key={e.jour} className="flex flex-col gap-2 border-t border-ligne pt-3 first:border-t-0 first:pt-0">
                      <p className="text-[13px] font-medium capitalize text-texte-2">{jourObservation.format(new Date(`${e.jour}T00:00:00Z`))}</p>
                      <p className="whitespace-pre-line text-[15px]">« {e.observations} »</p>
                      <ReponseObservation
                        clienteId={id}
                        jour={e.jour}
                        prenom={c.profils.prenom}
                        reponse={rep?.texte ?? null}
                        reponduLe={rep?.repondu_le ?? null}
                        vueLe={rep?.vue_le ?? null}
                      />
                    </li>
                  );
                })}
              </ListeObservations>
            ),
          )}
        </Carte>
      )}

      {vue === "semaines" && journal && (
        <Carte className="flex flex-col gap-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="font-titre text-xl font-bold">Journal quotidien</h2>
              <p className="text-[14px] text-texte-2">
                Ce qu’elle note chaque jour : moyennes par semaine, écarts par mois et synthèse, comme ton tableau.
              </p>
            </div>
            {journal.length > 0 && (
              <a href={`/coach/clientes/${id}/suivi/journal-export`} className={classesBouton("contour")} download>
                Exporter le journal (Excel / CSV)
              </a>
            )}
          </div>
          <VueJournal entrees={journal} debut={debutJournal} aujourdhui={aujJ} />
        </Carte>
      )}

      {vue === "bilans" && (
        <section className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-[14px] text-texte-2">Ses bilans, du plus récent au plus ancien. Touche un bilan pour l’ouvrir et lui répondre.</p>
            <div className="flex flex-wrap gap-2">
              <a href={`/coach/clientes/${id}/suivi/export`} className={classesBouton("contour")} download>
                Exporter (Excel / CSV)
              </a>
              <LienBouton href={`/coach/clientes/${id}/suivi/nouveau`} variante="contour">
                <IconePlus className="size-5" /> Saisir un bilan
              </LienBouton>
            </div>
          </div>
          {vueBilans(["historique"])}
        </section>
      )}

      {vue === "evolution" && vueBilans(["evolution"])}

      {vue === "photos" && (
        <section className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-[14px] text-texte-2">Ses photos de bilan, côte à côte pour comparer.</p>
            <LienBouton href={`/coach/clientes/${id}/suivi/nouveau?depart=1`} variante="contour">
              <IconePlus className="size-5" /> Ajouter ses photos de départ
            </LienBouton>
          </div>
          {photos.length > 0 ? vueBilans(["photos"]) : <p className="text-[14px] text-texte-2">Pas encore de photo.</p>}
        </section>
      )}

      {vue === "cycle" && cycle && cycle.mode !== "aucun" && (
        <Carte className="flex flex-col gap-2">
          <h2 className="font-titre text-xl font-bold">{cycle.mode === "cycle" ? "Son cycle" : "Sa périménopause"}</h2>
          {cycle.mode === "cycle" ? (
            <p className="text-[14.5px]">
              {situation
                ? `Aujourd’hui : jour ${situation.jour} de son cycle (${LIBELLE_PHASE[situation.phase]})${situation.retention ? ", période où le corps retient souvent de l’eau" : ""}. Cycle habituel : ${cycle.duree} jours.`
                : `Pas de règles notées récemment dans son journal. Cycle habituel : ${cycle.duree} jours.`}
            </p>
          ) : compteSymptomes.size ? (
            <ul className="flex flex-wrap gap-2 text-[14px]">
              {[...compteSymptomes].sort((a, b) => b[1] - a[1]).map(([code, n]) => (
                <li key={code} className="rounded-full bg-sable px-3 py-1">
                  {libelleSymptome(code)} · {n} jour{n > 1 ? "s" : ""}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[14.5px] text-texte-2">Aucun symptôme noté ces 14 derniers jours.</p>
          )}
          <p className="text-[12.5px] text-texte-2">
            {cycle.mode === "perimenopause" ? "Symptômes notés ces 14 derniers jours. " : ""}Suivi choisi par ta cliente, visible seulement par elle et toi. Repères indicatifs, jamais un avis médical.
          </p>
        </Carte>
      )}
    </div>
  );
}
