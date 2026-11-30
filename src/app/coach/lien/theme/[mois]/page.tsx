import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { IconeRetour } from "@/components/icones";
import { Surtitre } from "@/components/ui";
import { exigerCoach } from "@/lib/auth";
import { libelleMois } from "@/lib/lien-coach";
import { COLONNES_THEME, type Theme } from "@/lib/lien-coach-serveur";
import { themePourMois } from "@/lib/themes-depart";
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
  // « Automatique » (0051) : lu à part, rien avant la mise à jour.
  const { data: drapeau } = theme ? await supabase.from("themes_mois").select("auto").eq("mois", mois).maybeSingle<{ auto: boolean }>() : { data: null };
  if (theme) theme.auto = Boolean(drapeau?.auto);
  const pourAbonnees = new Set((abonnees ?? []).filter((a) => a.pour_abonnees).map((a) => a.id));
  // Pas encore de thème : le formulaire part du thème automatique du mois.
  const auto = themePourMois(mois);
  const depart: Theme = theme ?? { id: "", mois, titre: auto.titre, intro: auto.intro, actions: auto.actions, audio_id: null, ressource_ids: [], recette_ids: [], publie: true, auto: true };
  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <Link href="/coach/lien" className="inline-flex items-center gap-1 text-[14px] text-texte-2">
        <IconeRetour className="size-4" /> Rendez-vous
      </Link>
      <div>
        <Surtitre>Thème du mois</Surtitre>
        <h1 className="font-titre text-[32px] font-bold leading-tight first-letter:uppercase">{libelleMois(mois)}</h1>
        {(!theme || theme.auto) && (
          <p className="mt-2 rounded-xl bg-sable/50 p-3 text-[14.5px]">
            {theme ? "C’est le thème automatique du mois." : "Ce thème sera mis en place automatiquement le 1er du mois."} Tu peux le laisser tel quel, le modifier ou écrire le
            tien : dès que tu l’enregistres, c’est ta version qui compte.
          </p>
        )}
      </div>
      <FormulaireTheme
        mois={mois}
        theme={depart}
        ressources={(ressources ?? []).map((r) => ({ id: r.id, titre: r.titre, audio: Boolean(r.audio_path), pourAbonnees: pourAbonnees.has(r.id) }))}
        recettes={recettes ?? []}
      />
    </div>
  );
}
