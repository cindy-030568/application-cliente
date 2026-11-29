import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { IconeRetour } from "@/components/icones";
import { FormulaireBilan } from "@/components/suivi/formulaire-bilan";
import { exigerCliente } from "@/lib/auth";
import { aujourdhuiParis } from "@/lib/bilan";
import { chargerBilan, chargerChamps, champsVisibles, urlsPhotos } from "@/lib/suivi";
import type { AnglePhoto } from "@/lib/types";

export const metadata: Metadata = { title: "Modifier mon bilan" };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function PageModifierBilan({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const { supabase, fiche } = await exigerCliente();
  const bilan = await chargerBilan(supabase, id);
  if (!bilan) notFound();
  const tous = champsVisibles(await chargerChamps(supabase), fiche.mode_sans_chiffres);
  const estBilan =
    Boolean(bilan.echeance) ||
    bilan.valeurs.some((v) => tous.find((c) => c.id === v.champ_id)?.groupe === "ressenti");
  const champs = estBilan ? tous : tous.filter((c) => c.groupe === "mesure");
  const urls = await urlsPhotos(supabase, bilan.photos.map((p) => p.fichier_path));
  // Bilan rouvert par la coach (0048) : elle le complète et le renvoie.
  const { data: reouverture } = await supabase.from("bilans").select("rouvert_le, rouvert_mot, complete_le").eq("id", id).maybeSingle<{ rouvert_le: string | null; rouvert_mot: string | null; complete_le: string | null }>();
  const aCompleter = Boolean(reouverture?.rouvert_le && !reouverture.complete_le);

  const valeurs: Record<string, string> = {};
  const precisions: Record<string, string> = {};
  for (const v of bilan.valeurs) {
    valeurs[v.champ_id] = v.valeur_texte ?? (v.valeur_num !== null ? String(v.valeur_num).replace(".", ",") : "");
    if (v.precision) precisions[v.champ_id] = v.precision;
  }
  const photos: Partial<Record<AnglePhoto, string>> = {};
  for (const p of bilan.photos) {
    const url = urls.get(p.fichier_path);
    if (url) photos[p.angle] = url;
  }

  return (
    <div className="pt-encoche flex flex-col gap-6 px-5">
      <Link href={`/suivi/${bilan.id}`} className="inline-flex items-center gap-1 text-[15px] text-texte-2">
        <IconeRetour className="size-5" /> Retour
      </Link>
      <h1 className="font-titre text-[30px] font-bold leading-tight">{aCompleter ? "Compléter mon bilan" : "Modifier"}</h1>
      {aCompleter && reouverture?.rouvert_mot && (
        <div className="rounded-carte bg-accent-pale p-4">
          <p className="text-[12px] font-medium uppercase tracking-[0.14em] text-caramel-texte">Mon mot</p>
          <p className="mt-1 whitespace-pre-line text-[15px] leading-relaxed">{reouverture.rouvert_mot}</p>
        </div>
      )}
      <FormulaireBilan
        champs={champs}
        jours={fiche.frequence_bilan_jours}
        valeursInitiales={valeurs}
        precisionsInitiales={precisions}
        avecCommentaire={!estBilan || Boolean(bilan.commentaire)}
        photosInitiales={photos}
        bilanId={bilan.id}
        dateInitiale={bilan.date_mesure}
        dateMax={aujourdhuiParis()}
        commentaireInitial={bilan.commentaire ?? ""}
        sansPhotos={fiche.mode_sans_chiffres}
        redirection={aCompleter ? "/suivi/{id}?envoye=1" : "/suivi/{id}"}
        libelleEnvoi={aCompleter ? "Renvoyer mon bilan" : "Enregistrer les modifications"}
      />
    </div>
  );
}
