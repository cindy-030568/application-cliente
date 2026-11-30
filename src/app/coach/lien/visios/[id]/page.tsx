import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { IconeRetour } from "@/components/icones";
import { Surtitre } from "@/components/ui";
import { exigerCoach } from "@/lib/auth";
import { COLONNES_VISIO, type Visio } from "@/lib/lien-coach-serveur";
import { FormulaireVisio } from "../formulaire";

export const metadata: Metadata = { title: "Visio" };

export default async function PageVisio({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { supabase } = await exigerCoach();
  const { data: visio } = await supabase.from("visios").select(COLONNES_VISIO).eq("id", id).maybeSingle<Visio>();
  if (!visio) notFound();
  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <Link href="/coach/lien/visios" className="inline-flex items-center gap-1 text-[14px] text-texte-2">
        <IconeRetour className="size-4" /> Les visios
      </Link>
      <div>
        <Surtitre>Visio</Surtitre>
        <h1 className="font-titre text-[32px] font-bold leading-tight">{visio.titre}</h1>
      </div>
      <FormulaireVisio key={visio.id} visio={visio} />
    </div>
  );
}
