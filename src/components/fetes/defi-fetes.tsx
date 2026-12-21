"use client";

import { useEffect, useState } from "react";
import { DEFI_FETES } from "@/lib/fetes";

/** Le mini-défi des fêtes : coché sur son téléphone (rien n'est envoyé), remis à zéro chaque année. */
export function DefiFetes({ saison }: { saison: number }) {
  const cle = `fitw-defi-fetes-${saison}`;
  const [coches, setCoches] = useState<string[]>([]);
  useEffect(() => {
    try {
      const lu = JSON.parse(localStorage.getItem(cle) ?? "[]");
      // eslint-disable-next-line react-hooks/set-state-in-effect -- lecture unique du téléphone après l'affichage
      if (Array.isArray(lu)) setCoches(lu.filter((x): x is string => typeof x === "string"));
    } catch {
      // Navigation privée : on coche quand même, sans mémoriser.
    }
  }, [cle]);

  function basculer(id: string) {
    const suivant = coches.includes(id) ? coches.filter((x) => x !== id) : [...coches, id];
    setCoches(suivant);
    try {
      localStorage.setItem(cle, JSON.stringify(suivant));
    } catch {
      // Rien à faire : la case reste cochée tant que la page est ouverte.
    }
  }

  const faits = DEFI_FETES.filter((d) => coches.includes(d.id)).length;
  return (
    <div className="flex flex-col gap-3">
      <ul className="flex flex-col gap-2">
        {DEFI_FETES.map((d) => {
          const fait = coches.includes(d.id);
          return (
            <li key={d.id}>
              <label className={`flex cursor-pointer items-start gap-3 rounded-carte px-4 py-3 text-[15px] transition ${fait ? "bg-accent-pale" : "bg-creme"}`}>
                <input type="checkbox" checked={fait} onChange={() => basculer(d.id)} className="mt-0.5 size-5 shrink-0 accent-[var(--color-accent)]" />
                <span className={fait ? "text-texte-2 line-through decoration-accent/60" : ""}>{d.texte}</span>
              </label>
            </li>
          );
        })}
      </ul>
      <p className="text-center text-[14px] text-texte-2" aria-live="polite">
        {faits === DEFI_FETES.length
          ? "Tout est coché : bravo, tu as vécu des fêtes pleines de douceur 🎉"
          : faits > 0
            ? `${faits} sur ${DEFI_FETES.length} : continue comme ça ✨`
            : "Coche au fil des fêtes, à ton rythme 💛"}
      </p>
    </div>
  );
}
