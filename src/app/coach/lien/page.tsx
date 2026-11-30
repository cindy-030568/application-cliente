import type { Metadata } from "next";
import Link from "next/link";
import { Etiquette, Message, Surtitre } from "@/components/ui";
import { exigerCoach } from "@/lib/auth";
import { aujourdhuiParis } from "@/lib/bilan";
import { libelleMois, moisDe } from "@/lib/lien-coach";
import { themePourMois } from "@/lib/themes-depart";
import { OngletsLien } from "./onglets";

export const metadata: Metadata = { title: "Rendez-vous" };

const decaler = (mois: string, n: number) => {
  const d = new Date(`${mois}T00:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + n);
  return d.toISOString().slice(0, 10);
};

/** Rendez-vous avec tes clientes (coachées et abonnées) : le thème du mois. */
export default async function PageLien() {
  const { supabase } = await exigerCoach();
  const cemois = moisDe(aujourdhuiParis());
  const mois = [-1, 0, 1, 2].map((n) => decaler(cemois, n));
  const lireThemes = (colonnes: string) => supabase.from("themes_mois").select(colonnes).gte("mois", mois[0]).lte("mois", mois.at(-1)!).returns<{ mois: string; titre: string; publie: boolean; auto?: boolean }[]>();
  const [premier, { count: enAttente }] = await Promise.all([
    lireThemes("mois, titre, publie, auto"),
    supabase.from("questions_cindy").select("id", { count: "exact", head: true }).eq("statut", "en_attente"),
  ]);
  // Avant la mise à jour 0051 (pas encore de colonne « auto »).
  const { data: themes, error } = premier.error ? await lireThemes("mois, titre, publie") : premier;
  const parMois = new Map((themes ?? []).map((t) => [t.mois, t]));
  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <div>
        <Surtitre>Rendez-vous</Surtitre>
        <h1 className="font-titre text-[34px] font-bold leading-tight">Le lien avec tes clientes</h1>
        <p className="mt-1 text-[15px] text-texte-2">
          Le thème du mois, la visio mensuelle et ses replays, et « Ma question à Cindy » : pour tes clientes coachées et tes abonnées, sur leur page « Avec Cindy ».
        </p>
        <p className="mt-2 text-[14.5px] text-texte-2">
          Le thème change tout seul le 1er de chaque mois (un objectif par semaine). Si tu veux, ouvre un mois pour le modifier ou écrire le tien : ta version passe toujours avant.
        </p>
      </div>
      <OngletsLien actif="theme" enAttente={enAttente ?? 0} />
      {error ? (
        <Message ton="info">Fais d’abord la mise à jour de la base : fichier 0050_lien_coach.sql (voir le guide).</Message>
      ) : (
        <ul className="flex flex-col gap-2">
          {mois.map((m) => {
            const t = parMois.get(m);
            return (
              <li key={m}>
                <Link href={`/coach/lien/theme/${m.slice(0, 7)}`} className="flex flex-wrap items-center justify-between gap-3 rounded-carte bg-blanc-casse px-5 py-4 shadow-douce hover:bg-white">
                  <span className="flex flex-col">
                    <span className="font-medium first-letter:uppercase">
                      {libelleMois(m)}
                      {m === cemois && <span className="ml-2 text-[13px] font-normal text-caramel-texte">· en cours</span>}
                    </span>
                    <span className="text-[13.5px] text-texte-2">{t ? t.titre : `${themePourMois(m).titre} (prévu automatiquement)`}</span>
                  </span>
                  {t?.auto ? (
                    <Etiquette ton="vert">Automatique</Etiquette>
                  ) : t?.publie ? (
                    <Etiquette ton="vert">Publié</Etiquette>
                  ) : t ? (
                    <Etiquette ton="rose">Brouillon</Etiquette>
                  ) : (
                    <Etiquette ton="sable">Automatique le 1er</Etiquette>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
