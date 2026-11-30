import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { IconeRetour } from "@/components/icones";
import { Surtitre } from "@/components/ui";
import { exigerCoach } from "@/lib/auth";
import { libelleMois } from "@/lib/lien-coach";
import { COLONNES_THEME, type Theme } from "@/lib/lien-coach-serveur";
import { FormulaireTheme } from "./formulaire";

export const metadata: Metadata = { title: "Thème du mois" };

export default async function PageTheme({ params }: { params: Promise<{ mois: string }> }) {
  const { mois: brut } = await params;
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(brut)) notFound();
  const mois = `${brut}-01`;
  const { supabase } = await exigerCoach();
  const [{ data: theme }, { data: ressources }, { data: abonnees }, { data: recettes }] = await Promise.all([
    supabase.from("themes_mois").select(COLONNES_THEME).eq("mois", mois).maybeSingle<Theme>(),
    supabase.from("ressources").select("id, titre, audio_path").order("titre").returns<{ id: string; titre: string; audio_path: string | null }[]>(),
    supabase.from("ressources").select("id, pour_abonnees").returns<{ id: string; pour_abonnees: boolean }[]>(),
    supabase.from("recettes").select("id, titre").eq("publiee", true).order("titre").returns<{ id: string; titre: string }[]>(),
  ]);
  const pourAbonnees = new Set((abonnees ?? []).filter((a) => a.pour_abonnees).map((a) => a.id));
  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <Link href="/coach/lien" className="inline-flex items-center gap-1 text-[14px] text-texte-2">
        <IconeRetour className="size-4" /> Rendez-vous
      </Link>
      <div>
        <Surtitre>Thème du mois</Surtitre>
        <h1 className="font-titre text-[32px] font-bold leading-tight first-letter:uppercase">{libelleMois(mois)}</h1>
      </div>
      <FormulaireTheme
        mois={mois}
        theme={theme ?? null}
        ressources={(ressources ?? []).map((r) => ({ id: r.id, titre: r.titre, audio: Boolean(r.audio_path), pourAbonnees: pourAbonnees.has(r.id) }))}
        recettes={recettes ?? []}
      />
    </div>
  );
}
