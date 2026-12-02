"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Bouton, Message, cx } from "@/components/ui";
import { enregistrerPlusieursJours } from "@/app/journal-actions";
import type { CleColonne, Colonne, Modification } from "@/lib/journal-colonnes";

type Ligne = { jour: string; libelle: string; aujourdhui: boolean };

const cleCase = (jour: string, cle: CleColonne) => `${jour}|${cle}`;

/**
 * Le journal en tableau : un jour par ligne, une mesure par colonne.
 * Sur téléphone, une colonne à la fois (on choisit la mesure) ; sur ordinateur, tout le tableau.
 * « Entrée » descend au jour suivant ; on peut coller une colonne copiée depuis un tableur.
 */
export function TableauJours({ lignes, colonnes, initiales }: { lignes: Ligne[]; colonnes: Colonne[]; initiales: Record<string, string> }) {
  const router = useRouter();
  const [valeurs, setValeurs] = useState<Record<string, string>>(initiales);
  const [changees, setChangees] = useState<Set<string>>(new Set());
  const [active, setActive] = useState<CleColonne>(colonnes[0].cle);
  const [etat, setEtat] = useState<{ erreur?: string; succes?: string }>({});
  const [enCours, demarrer] = useTransition();
  const cases = useRef(new Map<string, HTMLInputElement>());

  // Ne pas perdre la saisie en quittant la page par erreur.
  useEffect(() => {
    if (!changees.size) return;
    const avertir = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", avertir);
    return () => window.removeEventListener("beforeunload", avertir);
  }, [changees]);

  const ecrire = (jour: string, cle: CleColonne, v: string) => {
    const k = cleCase(jour, cle);
    setValeurs((x) => ({ ...x, [k]: v }));
    setChangees((s) => {
      const n = new Set(s);
      if ((initiales[k] ?? "") === v) n.delete(k);
      else n.add(k);
      return n;
    });
    setEtat({});
  };

  const aller = (i: number, j: number) => {
    const l = lignes[i];
    const c = colonnes[j];
    if (l && c) cases.current.get(cleCase(l.jour, c.cle))?.focus();
  };

  /** Coller plusieurs valeurs (une colonne ou un bloc copié d'un tableur) : on remplit vers le bas, puis vers la droite. */
  const coller = (e: React.ClipboardEvent<HTMLInputElement>, i: number, j: number) => {
    const texte = e.clipboardData.getData("text");
    if (!/[\n\t]/.test(texte.trim())) return;
    e.preventDefault();
    const blocs = texte.replace(/\r/g, "").replace(/\n+$/, "").split("\n").map((r) => r.split("\t"));
    blocs.forEach((rangee, di) => rangee.forEach((v, dj) => {
      const l = lignes[i + di];
      const c = colonnes[j + dj];
      if (l && c) ecrire(l.jour, c.cle, v.trim());
    }));
  };

  const enregistrer = () =>
    demarrer(async () => {
      const modifs: Modification[] = [...changees].map((k) => {
        const [jour, cle] = k.split("|");
        return { jour, cle: cle as CleColonne, brut: valeurs[k] ?? "" };
      });
      const r = await enregistrerPlusieursJours(modifs);
      setEtat(r);
      if (!r.erreur) {
        setChangees(new Set());
        router.refresh();
      }
    });

  const colonneActive = colonnes.find((c) => c.cle === active)!;
  return (
    <div className="flex flex-col gap-4">
      {/* Téléphone : on choisit la mesure à recopier pour tous les jours. */}
      <div className="flex flex-col gap-2 md:hidden">
        <p className="text-sm font-medium">Quelle mesure recopier ?</p>
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Mesure">
          {colonnes.map((c) => (
            <button
              key={c.cle}
              type="button"
              role="tab"
              aria-selected={active === c.cle}
              onClick={() => setActive(c.cle)}
              className={cx(
                "rounded-full px-3.5 py-2 text-[14px] transition-colors",
                active === c.cle ? "bg-chocolat text-creme" : "bg-white text-chocolat shadow-douce",
              )}
            >
              {c.court}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto rounded-carte bg-blanc-casse shadow-douce">
        <table className="w-full border-collapse text-[14.5px]">
          <thead>
            <tr className="text-left text-[12.5px] text-texte-2">
              <th scope="col" className="px-3 py-2.5 font-medium">Jour</th>
              {colonnes.map((c) => (
                <th key={c.cle} scope="col" className={cx("px-1.5 py-2.5 font-medium", c.cle !== active && "hidden md:table-cell")}>
                  <span className="md:hidden">{colonneActive.titre}</span>
                  <span className="hidden md:inline">{c.court}{c.unite && !c.unite.startsWith("/") ? ` (${c.unite})` : c.unite ? ` ${c.unite}` : ""}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {lignes.map((l, i) => (
              <tr key={l.jour} className="border-t border-ligne">
                <th scope="row" className="whitespace-nowrap px-3 py-1.5 text-left font-normal first-letter:uppercase">
                  {l.aujourdhui ? <strong>Aujourd’hui</strong> : l.libelle}
                </th>
                {colonnes.map((c, j) => {
                  const k = cleCase(l.jour, c.cle);
                  return (
                    <td key={c.cle} className={cx("px-1.5 py-1.5", c.cle !== active && "hidden md:table-cell")}>
                      <input
                        ref={(el) => {
                          if (el) cases.current.set(k, el);
                          else cases.current.delete(k);
                        }}
                        value={valeurs[k] ?? ""}
                        onChange={(e) => ecrire(l.jour, c.cle, e.target.value)}
                        onPaste={(e) => coller(e, i, j)}
                        // Comme dans un tableur : ce qu'on tape remplace le contenu de la case.
                        onFocus={(e) => e.currentTarget.select()}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === "ArrowDown") {
                            e.preventDefault();
                            aller(i + 1, j);
                          } else if (e.key === "ArrowUp") {
                            e.preventDefault();
                            aller(i - 1, j);
                          }
                        }}
                        inputMode={c.clavier}
                        enterKeyHint="next"
                        autoComplete="off"
                        aria-label={`${c.titre}, ${l.aujourdhui ? "aujourd’hui" : l.libelle}`}
                        className={cx(
                          "h-11 w-full min-w-[4.5rem] rounded-lg border bg-white px-2.5 text-[16px] text-chocolat focus:border-chocolat focus:outline-none focus:ring-2 focus:ring-accent-pale",
                          changees.has(k) ? "border-accent" : "border-ligne",
                        )}
                      />
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="sticky bottom-[calc(88px+env(safe-area-inset-bottom))] z-10 -mx-2 flex flex-col gap-2 rounded-carte bg-creme/95 p-2 backdrop-blur">
        {etat.erreur && <Message ton="erreur">{etat.erreur}</Message>}
        {etat.succes && <Message ton="succes">{etat.succes}</Message>}
        <Bouton type="button" pleineLargeur disabled={enCours || changees.size === 0} onClick={enregistrer}>
          {enCours ? "Enregistrement…" : changees.size ? `Enregistrer (${changees.size} case${changees.size > 1 ? "s" : ""})` : "Enregistrer"}
        </Bouton>
      </div>
    </div>
  );
}
