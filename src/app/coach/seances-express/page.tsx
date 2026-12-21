import type { Metadata } from "next";
import Link from "next/link";
import { IconePlus } from "@/components/icones";
import { Carte, Etiquette, LienBouton, Message, Surtitre } from "@/components/ui";
import { exigerCoach } from "@/lib/auth";
import { DEMANDE_SEANCE_EXPRESS, CONSIGNE_SEANCE_EXPRESS, libelleNiveau, lireSeancesDepart, messageAjoutDepart } from "@/lib/seances-express";
import depart from "../../../../data/seances-express-depart.json";
import { ImportSeancesDepart } from "./import-depart";
import { lireSeancesExpress } from "@/lib/seances-express-serveur";
import { BoutonCopier } from "../clientes/[id]/programme-sportif/composants";
import { MESSAGE_EXPRESS_SANS_SPORT } from "@/lib/annonces";
import { PrevenirSansSport } from "./prevenir-sans-sport";

export const metadata: Metadata = { title: "Séances express" };

/** Bibliothèque des séances express (séances de secours à la carte). */
export default async function PageSeancesExpress({ searchParams }: { searchParams: Promise<{ ajoutees?: string; brouillon?: string }> }) {
  const sp = await searchParams;
  const ajoutees = Number(sp.ajoutees);
  const { supabase } = await exigerCoach();
  const [seances, { data: faites }, sansSport] = await Promise.all([
    lireSeancesExpress(supabase),
    supabase.from("seances_faites").select("seance_express_id").not("seance_express_id", "is", null).limit(5000),
    supabase
      .from("clientes")
      .select("id", { count: "exact", head: true })
      .eq("suivi_sport", false)
      .eq("formule", "coaching")
      .in("statut", ["active", "terminee"]),
  ]);
  const titres = new Set((seances ?? []).map((x) => x.titre.trim().toLowerCase()));
  const aAjouter = seances === null ? [] : lireSeancesDepart(depart).filter((x) => !titres.has(x.titre.toLowerCase()));
  const nbFaites = new Map<string, number>();
  for (const f of faites ?? []) nbFaites.set(f.seance_express_id as string, (nbFaites.get(f.seance_express_id as string) ?? 0) + 1);
  return (
    <div className="flex max-w-4xl flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Surtitre>Séances express</Surtitre>
          <h1 className="font-titre text-[34px] font-bold leading-tight">Mes séances de secours</h1>
          <p className="mt-1 text-[15px] text-texte-2">
            Des séances courtes, pour les jours où tes clientes ne peuvent pas faire leur programme. Elles les trouvent dans « Séances express » et les font en mode séance guidée.
          </p>
        </div>
        <LienBouton href="/coach/seances-express/nouvelle">
          <IconePlus className="size-5" /> Nouvelle séance
        </LienBouton>
      </div>

      {Number.isInteger(ajoutees) && ajoutees > 0 && <Message ton="succes">{messageAjoutDepart(ajoutees, sp.brouillon === "1")}</Message>}

      {aAjouter.length > 0 && (
        <Carte className="flex flex-col gap-3 ring-2 ring-accent/30">
          <h2 className="font-titre text-lg font-bold">{aAjouter.length} nouvelles séances prêtes à ajouter ⚡</h2>
          <p className="text-[14px] text-texte-2">
            De 5 à 30 min, pour tous les niveaux : mobilité, renfo, cardio, gainage, étirements et marche à la maison, surtout sans matériel ou avec un tapis.
          </p>
          <ul className="flex flex-wrap gap-1.5 text-[13px]">
            {aAjouter.map((x) => (
              <li key={x.titre} className="rounded-full bg-creme px-3 py-1">
                {x.titre} · {x.duree_minutes} min
              </li>
            ))}
          </ul>
          <ImportSeancesDepart nombre={aAjouter.length} />
        </Carte>
      )}

      <Carte className="flex flex-col gap-4">
        <h2 className="font-titre text-lg font-bold">Préparer une séance avec Claude</h2>
        <BoutonCopier texte={CONSIGNE_SEANCE_EXPRESS} libelle="Copier la consigne" aide="Colle-la dans Claude, décris la séance voulue, puis dis « format application »." />
        <BoutonCopier
          texte={DEMANDE_SEANCE_EXPRESS}
          libelle="Copier le message pour une séance déjà écrite"
          aide="Colle ce message dans Claude avec ta séance en PDF (ou son texte) : il la retranscrit au format de l’appli."
        />
      </Carte>

      {seances !== null && (
        <Carte className="flex flex-col gap-3">
          <h2 className="font-titre text-lg font-bold">Prévenir les clientes sans suivi sport</h2>
          {seances.some((x) => x.publiee) ? (
            <PrevenirSansSport message={MESSAGE_EXPRESS_SANS_SPORT} nombre={sansSport.error ? null : (sansSport.count ?? null)} />
          ) : (
            <p className="text-[14px] text-texte-2">
              Publie d’abord au moins une séance express (ouvre une séance → « Publier ») : tu pourras ensuite prévenir tes clientes sans suivi sport d’ici.
            </p>
          )}
        </Carte>
      )}

      {seances === null ? (
        <Message ton="info">Fais d’abord la mise à jour de la base : fichier 0040_seances_express.sql (voir le guide).</Message>
      ) : seances.length === 0 ? (
        <p className="text-[15px] text-texte-2">Aucune séance express pour l’instant : crée la première !</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {seances.map((s) => (
            <li key={s.id}>
              <Link href={`/coach/seances-express/${s.id}`} className="flex h-full flex-col gap-2 rounded-carte bg-blanc-casse p-4 shadow-douce hover:ring-2 hover:ring-accent/30">
                <span className="flex items-start justify-between gap-2">
                  <span className="font-titre text-lg font-bold leading-tight">{s.titre}</span>
                  {s.publiee ? <Etiquette ton="vert">Publiée</Etiquette> : <Etiquette ton="rose">Brouillon</Etiquette>}
                </span>
                <span className="text-[13.5px] text-texte-2">
                  {s.duree_minutes} min · {s.type} · {libelleNiveau(s.niveau)} · {s.materiel.length ? s.materiel.join(", ") : "sans matériel"}
                </span>
                <span className="text-[13px] text-texte-2">
                  {s.visibilite === "toutes" ? "Toutes les clientes" : "Certaines clientes"} · faite {nbFaites.get(s.id) ?? 0} fois
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
