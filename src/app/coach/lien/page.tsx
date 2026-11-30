import type { Metadata } from "next";
import Link from "next/link";
import { Etiquette, Message, Surtitre } from "@/components/ui";
import { exigerCoach } from "@/lib/auth";
import { aujourdhuiParis } from "@/lib/bilan";
import { libelleMois, moisDe } from "@/lib/lien-coach";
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
  const [{ data: themes, error }, { count: enAttente }] = await Promise.all([
    supabase.from("themes_mois").select("mois, titre, publie").gte("mois", mois[0]).lte("mois", mois.at(-1)!),
    supabase.from("questions_cindy").select("id", { count: "exact", head: true }).eq("statut", "en_attente"),
  ]);
  const parMois = new Map((themes ?? []).map((t) => [t.mois as string, t as { mois: string; titre: string; publie: boolean }]));
  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <div>
        <Surtitre>Rendez-vous</Surtitre>
        <h1 className="font-titre text-[34px] font-bold leading-tight">Le lien avec tes clientes</h1>
        <p className="mt-1 text-[15px] text-texte-2">
          Le thème du mois, la visio mensuelle et ses replays, et « Ma question à Cindy » : pour tes clientes coachées et tes abonnées, sur leur page « Avec Cindy ».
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
                    <span className="text-[13.5px] text-texte-2">{t ? t.titre : "Pas encore de thème"}</span>
                  </span>
                  {t?.publie ? <Etiquette ton="vert">Publié</Etiquette> : t ? <Etiquette ton="rose">Brouillon</Etiquette> : <Etiquette ton="sable">À préparer</Etiquette>}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
