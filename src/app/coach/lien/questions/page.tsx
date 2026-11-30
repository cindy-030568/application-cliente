import type { Metadata } from "next";
import { Carte, Etiquette, Message, Surtitre } from "@/components/ui";
import { exigerCoach } from "@/lib/auth";
import { STATUTS_QUESTION, libelleMois, type StatutQuestion } from "@/lib/lien-coach";
import { OngletsLien } from "../onglets";
import { ReponseQuestion } from "./reponse";

export const metadata: Metadata = { title: "Questions" };

type Ligne = { id: string; mois: string; question: string; reponse: string | null; statut: StatutQuestion; created_at: string; vu_le: string | null; clientes: { formule: string } | { formule: string }[] | null };

/** « Ma question à Cindy » : les questions en attente, puis celles déjà répondues. Anonymes, même pour toi. */
export default async function PageQuestions() {
  const { supabase } = await exigerCoach();
  const { data, error } = await supabase
    .from("questions_cindy")
    .select("id, mois, question, reponse, statut, created_at, vu_le, clientes(formule)")
    .order("created_at", { ascending: false })
    .limit(200)
    .returns<Ligne[]>();
  const enAttente = (data ?? []).filter((q) => q.statut === "en_attente").reverse();
  const repondues = (data ?? []).filter((q) => q.statut !== "en_attente").slice(0, 40);
  // La coach ne voit les fiches que de ses coachées : sans fiche visible, c'est une abonnée.
  const origine = (q: Ligne) => ((Array.isArray(q.clientes) ? q.clientes[0] : q.clientes) ? "Coachée" : "Abonnée");
  const bloc = (q: Ligne) => (
    <Carte key={q.id} className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2 text-[13px] text-texte-2">
        <Etiquette ton="sable">{origine(q)}</Etiquette>
        <span className="first-letter:uppercase">{libelleMois(q.mois)}</span>
        {q.statut !== "en_attente" && <Etiquette ton="vert">{STATUTS_QUESTION[q.statut]}</Etiquette>}
        {q.vu_le && <span>· réponse lue</span>}
      </div>
      <p className="whitespace-pre-line text-[16px] italic">« {q.question} »</p>
      <ReponseQuestion id={q.id} reponse={q.reponse} statut={q.statut} />
    </Carte>
  );
  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <div>
        <Surtitre>Rendez-vous</Surtitre>
        <h1 className="font-titre text-[34px] font-bold leading-tight">Ma question à Cindy</h1>
        <p className="mt-1 text-[15px] text-texte-2">Une question par mois et par personne. Les questions sont anonymes, même pour toi : tu vois seulement si elle vient d’une coachée ou d’une abonnée.</p>
      </div>
      <OngletsLien actif="questions" enAttente={enAttente.length} />
      {error ? (
        <Message ton="info">Fais d’abord la mise à jour de la base : fichier 0050_lien_coach.sql (voir le guide).</Message>
      ) : (
        <>
          <section className="flex flex-col gap-3">
            <h2 className="font-titre text-xl font-bold">En attente ({enAttente.length})</h2>
            {enAttente.length ? enAttente.map(bloc) : <p className="text-[15px] text-texte-2">Aucune question en attente 💛</p>}
          </section>
          {repondues.length > 0 && (
            <section className="flex flex-col gap-3">
              <h2 className="font-titre text-xl font-bold">Déjà répondues</h2>
              {repondues.map(bloc)}
            </section>
          )}
        </>
      )}
    </div>
  );
}
