import type { Metadata } from "next";
import Link from "next/link";
import { IconeRetour } from "@/components/icones";
import { Carte } from "@/components/ui";
import { exigerAbonnee } from "@/lib/auth";
import { aujourdhuiParis } from "@/lib/bilan";
import { LIGNES, MOTS_TENDANCE, bilanAPreparer, finDuMois, moisPrecedent, moisSuivant, nomMois, objectifsSuggeres, tendance, valeurLisible } from "@/lib/bilan-mois";
import { assurerBilanMois, lireBilansMois } from "@/lib/bilan-mois-serveur";
import { libelleMois } from "@/lib/lien-coach";
import { createAdminClient } from "@/lib/supabase/admin";
import { ChoixObjectif } from "./objectif";

export const metadata: Metadata = { title: "Mon bilan du mois" };

/** Son bilan du mois (le dernier, ou un ancien) : chiffres comparés au mois d'avant, mon mot, son objectif. */
export default async function PageBilanMois({ searchParams }: { searchParams: Promise<{ mois?: string }> }) {
  const { supabase, profil, fiche } = await exigerAbonnee();
  const { mois: demande } = await searchParams;
  const auj = aujourdhuiParis();
  let bilans = await lireBilansMois(supabase, profil.id);
  // Pas encore préparé ce matin (tâche en retard) : on le prépare maintenant.
  const attendu = bilanAPreparer(auj);
  if (bilans && attendu && !bilans.some((b) => b.mois === attendu) && process.env.SUPABASE_SECRET_KEY) {
    // Seulement si elle était déjà abonnée pendant ce mois-là.
    const { data: c } = await supabase.from("clientes").select("date_debut").eq("id", profil.id).maybeSingle<{ date_debut: string | null }>();
    if ((!c?.date_debut || c.date_debut <= finDuMois(attendu)) && await assurerBilanMois(createAdminClient(), profil.id, profil.prenom ?? "", attendu).catch(() => false)) bilans = await lireBilansMois(supabase, profil.id);
  }
  const b = bilans?.find((x) => x.mois === demande) ?? bilans?.[0] ?? null;
  const sansChiffres = fiche.mode_sans_chiffres;

  return (
    <div className="pt-encoche flex flex-col gap-5 px-5 pb-6">
      <Link href="/espace" className="inline-flex items-center gap-1 text-[15px] text-texte-2">
        <IconeRetour className="size-5" /> Accueil
      </Link>
      {!b ? (
        <>
          <h1 className="font-titre text-[30px] font-bold leading-tight">Mon bilan du mois</h1>
          <Carte>
            <p className="text-[15px]">
              Ton premier bilan arrivera le 1er du mois prochain : ton énergie, ton sommeil, tes pas, tes séances et tes défis, comparés au mois d’avant. Remplis ton journal au fil
              des jours, c’est lui qui nourrit ton bilan 📔
            </p>
          </Carte>
        </>
      ) : (
        <>
          <div className="flex flex-col gap-1">
            <span className="text-[12px] font-medium uppercase tracking-[0.14em] text-caramel-texte">Mon bilan du mois</span>
            <h1 className="font-titre text-[30px] font-bold leading-tight first-letter:uppercase">{libelleMois(b.mois)}</h1>
          </div>
          {b.mot && <p className="font-main text-[22px] leading-snug text-caramel-texte">{b.mot}</p>}

          <Carte className="flex flex-col gap-1">
            <h2 className="font-titre text-xl font-bold">Mon mois en un coup d’œil</h2>
            <p className="text-[13.5px] text-texte-2">{sansChiffres ? `Comparé à ${nomMois(moisPrecedent(b.mois))}.` : `Entre parenthèses : ${nomMois(moisPrecedent(b.mois))}.`}</p>
            <ul className="mt-2 flex flex-col divide-y divide-ligne">
              {LIGNES.map(({ mesure, emoji, titre }) => {
                const a = b.donnees.actuel[mesure];
                const p = b.donnees.precedent[mesure];
                const t = tendance(mesure, a, p);
                const va = valeurLisible(mesure, a);
                if (va === null && valeurLisible(mesure, p) === null) return null;
                return (
                  <li key={mesure} className="flex items-center justify-between gap-3 py-2.5 text-[15px]">
                    <span>
                      <span aria-hidden>{emoji}</span> {titre}
                    </span>
                    <span className="text-right">
                      {sansChiffres ? (
                        <span className="font-medium">{t ? MOTS_TENDANCE[t] : va === null ? "Pas noté" : "Noté ✓"}</span>
                      ) : (
                        <>
                          <span className="font-medium">{va ?? "–"}</span>
                          {valeurLisible(mesure, p) !== null && <span className="text-[13px] text-texte-2"> ({valeurLisible(mesure, p)})</span>}
                          {t && <span className="ml-1.5" aria-label={MOTS_TENDANCE[t]}>{t === "hausse" ? "↗" : t === "baisse" ? "↘" : "→"}</span>}
                        </>
                      )}
                    </span>
                  </li>
                );
              })}
            </ul>
          </Carte>

          {b.donnees.objectifPrecedent && (
            <Carte className="flex flex-col gap-1">
              <h2 className="font-titre text-xl font-bold">Mon objectif de {nomMois(b.mois)}</h2>
              <p className="text-[15px]">« {b.donnees.objectifPrecedent} »</p>
              <p className="text-[13.5px] text-texte-2">Prends un instant pour regarder le chemin parcouru : chaque essai compte, même imparfait.</p>
            </Carte>
          )}

          <Carte className="flex flex-col gap-3">
            <h2 className="font-titre text-xl font-bold">Mon objectif pour {nomMois(moisSuivant(b.mois))}</h2>
            <p className="text-[14px] text-texte-2">Un seul, simple et concret : c’est comme ça qu’on avance.</p>
            <ChoixObjectif mois={b.mois} moisSuivant={nomMois(moisSuivant(b.mois))} actuel={b.objectif} idees={objectifsSuggeres(b.donnees.actuel)} nouveau={!b.vu_le} />
          </Carte>

          {bilans && bilans.length > 1 && (
            <Carte className="flex flex-col gap-2">
              <h2 className="font-titre text-xl font-bold">Mes bilans précédents</h2>
              <ul className="flex flex-wrap gap-2">
                {bilans.map((x) => (
                  <li key={x.mois}>
                    <Link
                      href={`/espace/bilan-du-mois?mois=${x.mois}`}
                      aria-current={x.mois === b.mois ? "page" : undefined}
                      className={`inline-block rounded-full px-3.5 py-1.5 text-[14px] first-letter:uppercase ${x.mois === b.mois ? "bg-chocolat text-creme" : "bg-sable/60"}`}
                    >
                      {libelleMois(x.mois)}
                    </Link>
                  </li>
                ))}
              </ul>
            </Carte>
          )}
        </>
      )}
    </div>
  );
}

