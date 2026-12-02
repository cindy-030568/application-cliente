import { headers } from "next/headers";
import { analyserNavigateur, libelleNavigateur } from "@/lib/navigateur";
import { MarqueurAppliPrete } from "./marqueur-appli-prete";

/**
 * Navigateur trop ancien : la page s'affiche mais les boutons ne réagissent pas.
 * 1. Navigateur connu comme trop ancien : on prévient tout de suite.
 * 2. Sinon, si l'appli n'a pas démarré au bout de quelques secondes (aucun code ne tourne) : le même mot apparaît.
 * Le nom du navigateur est affiché pour qu'elle puisse me le donner.
 */
export async function AlerteNavigateur() {
  const nav = analyserNavigateur((await headers()).get("user-agent"));
  const libelle = nav ? libelleNavigateur(nav) : null;
  const texte = (
    <>
      <strong>Ton navigateur{libelle ? ` (${libelle})` : ""} est trop ancien pour l’appli</strong> : les boutons risquent de ne pas réagir, et tes réponses de ne pas partir.
      Mets-le à jour, ou utilise un navigateur récent (Chrome, Edge, Firefox ou Safari à jour), ou ton téléphone 💛
    </>
  );
  return (
    <>
      <MarqueurAppliPrete />
      {nav?.ancien ? (
        <div role="alert" className="mx-auto mt-3 w-full max-w-lg px-5">
          <p className="rounded-carte bg-accent-pale p-4 text-[14.5px] leading-relaxed text-chocolat">{texte}</p>
        </div>
      ) : (
        <div role="alert" className="alerte-sans-js fixed inset-x-0 top-0 z-[60] p-3">
          <p className="mx-auto max-w-lg rounded-carte bg-accent-pale p-4 text-[14.5px] leading-relaxed text-chocolat shadow-douce">{texte}</p>
        </div>
      )}
    </>
  );
}
