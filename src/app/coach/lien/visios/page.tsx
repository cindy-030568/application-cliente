import type { Metadata } from "next";
import Link from "next/link";
import { Etiquette, Message, Surtitre } from "@/components/ui";
import { exigerCoach } from "@/lib/auth";
import { dateVisio } from "@/lib/lien-coach";
import { COLONNES_VISIO, type Visio } from "@/lib/lien-coach-serveur";
import { OngletsLien } from "../onglets";
import { FormulaireVisio } from "./formulaire";

export const metadata: Metadata = { title: "Visios" };

export default async function PageVisios() {
  const { supabase } = await exigerCoach();
  const [{ data: visios, error }, { count: enAttente }] = await Promise.all([
    supabase.from("visios").select(COLONNES_VISIO).order("debut", { ascending: false }).limit(40).returns<Visio[]>(),
    supabase.from("questions_cindy").select("id", { count: "exact", head: true }).eq("statut", "en_attente"),
  ]);
  const maintenant = new Date().toISOString();
  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <div>
        <Surtitre>Rendez-vous</Surtitre>
        <h1 className="font-titre text-[34px] font-bold leading-tight">Les visios</h1>
      </div>
      <OngletsLien actif="visios" enAttente={enAttente ?? 0} />
      {error ? (
        <Message ton="info">Fais d’abord la mise à jour de la base : fichier 0050_lien_coach.sql (voir le guide).</Message>
      ) : (
        <>
          {(visios ?? []).length > 0 && (
            <ul className="flex flex-col gap-2">
              {(visios ?? []).map((v) => (
                <li key={v.id}>
                  <Link href={`/coach/lien/visios/${v.id}`} className="flex flex-wrap items-center justify-between gap-3 rounded-carte bg-blanc-casse px-5 py-4 shadow-douce hover:bg-white">
                    <span className="flex flex-col">
                      <span className="font-medium">{v.titre}</span>
                      <span className="text-[13.5px] text-texte-2 first-letter:uppercase">{dateVisio(v.debut)}</span>
                    </span>
                    <span className="flex gap-2">
                      {!v.publie && <Etiquette ton="rose">Brouillon</Etiquette>}
                      {v.replay_youtube ? <Etiquette ton="vert">Replay en ligne</Etiquette> : v.debut < maintenant ? <Etiquette ton="sable">Replay à ajouter</Etiquette> : <Etiquette ton="sable">À venir</Etiquette>}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <section className="flex flex-col gap-3">
            <h2 className="font-titre text-xl font-bold">Nouvelle visio</h2>
            <FormulaireVisio visio={null} />
          </section>
        </>
      )}
    </div>
  );
}
