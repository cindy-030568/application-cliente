import Link from "next/link";
import { cx } from "@/components/ui";

/** Les trois onglets de « Rendez-vous » : thème du mois, visios, questions. */
export function OngletsLien({ actif, enAttente = 0 }: { actif: "theme" | "visios" | "questions"; enAttente?: number }) {
  const onglets = [
    { cle: "theme", label: "Thème du mois", href: "/coach/lien" },
    { cle: "visios", label: "Visios", href: "/coach/lien/visios" },
    { cle: "questions", label: `Questions${enAttente ? ` (${enAttente})` : ""}`, href: "/coach/lien/questions" },
  ];
  return (
    <nav aria-label="Rendez-vous" className="flex flex-wrap gap-2">
      {onglets.map((o) => (
        <Link
          key={o.cle}
          href={o.href}
          aria-current={o.cle === actif ? "page" : undefined}
          className={cx("rounded-full px-4 py-2 text-[14.5px]", o.cle === actif ? "bg-chocolat text-creme" : "bg-blanc-casse text-chocolat shadow-douce hover:bg-white")}
        >
          {o.label}
        </Link>
      ))}
    </nav>
  );
}
