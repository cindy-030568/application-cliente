import Link from "next/link";
import { IconeFleche, IconeRecettes } from "@/components/icones";
import { Carte } from "@/components/ui";
import { REPERES_FETES } from "@/lib/fetes";
import { DefiFetes } from "./defi-fetes";

export type RecetteFetes = { titre: string; href: string; photo: string | null };
export type GroupeRecettesFetes = { moment: string; recettes: RecetteFetes[] };
export type SeanceFetes = { id: string; titre: string; duree: number };

/** Le contenu de la page « Spécial fêtes », le même pour les clientes coachées et les abonnées. */
export function ModuleFetes({
  saison,
  recettes,
  lienRecettes,
  seances,
  lienSeances,
}: {
  saison: number;
  recettes: GroupeRecettesFetes[];
  lienRecettes: string;
  seances: SeanceFetes[];
  lienSeances: string | null;
}) {
  return (
    <div className="flex flex-col gap-6 px-5 pb-8 pt-3">
      <Carte className="flex flex-col gap-2 bg-chocolat text-creme">
        <p className="font-main text-[26px] leading-tight">Des fêtes sereines, et gourmandes 🎄</p>
        <p className="text-[15px] leading-relaxed text-creme/90">
          Les fêtes, c’est fait pour en profiter : les bons repas, les gens qu’on aime, les moments qui comptent. Pas de régime, pas de
          culpabilité, pas de « rattrapage » en janvier. Voici mes repères pour te sentir bien, avant, pendant et après 💛
        </p>
      </Carte>

      <section className="flex flex-col gap-3" aria-labelledby="titre-reperes">
        <h2 id="titre-reperes" className="font-titre text-[22px] font-bold">
          Mes repères pour les repas de fête
        </h2>
        {REPERES_FETES.map((r) => (
          <details key={r.titre} className="group rounded-carte bg-blanc-casse shadow-douce" open={r.titre === "Pendant le repas"}>
            <summary className="flex cursor-pointer list-none items-center gap-3 p-4 font-medium [&::-webkit-details-marker]:hidden">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent-pale text-lg" aria-hidden>
                {r.emoji}
              </span>
              <span className="flex-1">{r.titre}</span>
              <IconeFleche className="size-4 shrink-0 text-texte-2 transition group-open:rotate-90" />
            </summary>
            <ul className="flex flex-col gap-2 px-4 pb-4 text-[15px] leading-relaxed">
              {r.conseils.map((c) => (
                <li key={c} className="flex gap-2">
                  <span className="text-accent" aria-hidden>
                    •
                  </span>
                  <span>{c}</span>
                </li>
              ))}
            </ul>
          </details>
        ))}
      </section>

      <section className="flex flex-col gap-3" aria-labelledby="titre-defi-fetes">
        <div className="flex flex-col gap-1">
          <h2 id="titre-defi-fetes" className="font-titre text-[22px] font-bold">
            Mon mini-défi des fêtes ✨
          </h2>
          <p className="text-[15px] text-texte-2">Des petites choses pour prendre soin de toi, sans aucun chiffre. Rien n’est envoyé : c’est juste pour toi.</p>
        </div>
        <Carte className="p-3">
          <DefiFetes saison={saison} />
        </Carte>
      </section>

      <section className="flex flex-col gap-3" aria-labelledby="titre-recettes-fetes">
        <h2 id="titre-recettes-fetes" className="font-titre text-[22px] font-bold">
          Mes recettes pour les fêtes
        </h2>
        {recettes.length === 0 ? (
          <Link href={lienRecettes} className="flex items-center justify-between gap-3 rounded-carte bg-blanc-casse p-4 text-[15px] shadow-douce">
            <span>Retrouve toutes mes recettes, légères et gourmandes, dans tes recettes 🍽️</span>
            <IconeFleche className="size-4 shrink-0 text-texte-2" />
          </Link>
        ) : (
          recettes.map((g) => (
            <div key={g.moment} className="flex flex-col gap-2">
              <h3 className="text-[14px] font-medium uppercase tracking-wide text-caramel-texte">{g.moment}</h3>
              <ul className="defilement -mx-5 flex gap-3 overflow-x-auto px-5 pb-1">
                {g.recettes.map((x) => (
                  <li key={x.href} className="w-40 shrink-0">
                    <Link href={x.href} className="flex h-full flex-col overflow-hidden rounded-carte bg-blanc-casse shadow-douce">
                      <span className="aspect-[4/3] w-full bg-gradient-to-br from-caramel-clair/60 to-accent-pale">
                        {x.photo ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={x.photo} alt="" className="size-full object-cover" loading="lazy" />
                        ) : (
                          <span className="flex size-full items-center justify-center text-chocolat/40">
                            <IconeRecettes className="size-8" />
                          </span>
                        )}
                      </span>
                      <span className="p-3 text-[14px] font-medium leading-snug">{x.titre}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))
        )}
      </section>

      {lienSeances && (
        <section className="flex flex-col gap-3" aria-labelledby="titre-seances-fetes">
          <div className="flex flex-col gap-1">
            <h2 id="titre-seances-fetes" className="font-titre text-[22px] font-bold">
              Bouger pendant les fêtes ⚡
            </h2>
            <p className="text-[15px] text-texte-2">Une balade digestive, un peu de mobilité, du cardio tout doux : même 10 minutes, ça fait du bien.</p>
          </div>
          {seances.map((s) => (
            <Link key={s.id} href={`/seance/express/${s.id}`} className="flex items-center gap-4 rounded-carte bg-blanc-casse p-4 shadow-douce">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-accent-pale text-[14px] font-medium">{s.duree}′</span>
              <span className="flex-1 font-medium">{s.titre}</span>
              <IconeFleche className="size-4 shrink-0 text-texte-2" />
            </Link>
          ))}
          <Link href={lienSeances} className="flex items-center justify-between gap-3 rounded-carte border border-dashed border-caramel-clair px-4 py-3 text-[14.5px]">
            <span>Toutes mes séances express</span>
            <IconeFleche className="size-4 shrink-0 text-texte-2" />
          </Link>
        </section>
      )}

      <p className="text-center font-main text-[22px] leading-tight text-caramel-texte">Je te souhaite de très belles fêtes 💛 Cindy</p>
    </div>
  );
}

/** Hors période : la page reste accessible, avec un petit mot. */
export function FetesTerminees() {
  return (
    <div className="px-5 pb-8 pt-3">
      <Carte className="flex flex-col items-center gap-2 text-center">
        <span className="text-3xl" aria-hidden>
          🎄
        </span>
        <p className="font-medium">Le module des fêtes revient le 20 décembre</p>
        <p className="text-[15px] text-texte-2">En attendant, toutes mes recettes et séances sont là pour toi toute l’année 💛</p>
      </Carte>
    </div>
  );
}

/** La carte « Spécial fêtes » en haut de l'accueil, du 20 décembre au 2 janvier. */
export function CarteFetes({ href, mot }: { href: string; mot: string }) {
  return (
    <Link
      href={href}
      className="relative flex items-center gap-4 overflow-hidden rounded-carte bg-gradient-to-br from-chocolat to-[#6b3a2a] p-5 text-creme shadow-douce apparition"
    >
      <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-creme/15 text-2xl" aria-hidden>
        🎄
      </span>
      <span className="flex flex-1 flex-col gap-0.5">
        <span className="font-titre text-[19px] font-bold">Spécial fêtes</span>
        <span className="text-[14px] text-creme/85">{mot}</span>
        <span className="text-[13.5px] text-creme/70">Mes repères, mes recettes et ton mini-défi</span>
      </span>
      <IconeFleche className="size-5 shrink-0 text-creme/80" />
    </Link>
  );
}
