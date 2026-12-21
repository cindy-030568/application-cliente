/**
 * Module « Spécial fêtes » : visible chaque année du 20 décembre au 2 janvier (heure de Paris).
 * Textes écrits pour fitw_cindy, à la première personne. Logique pure, testée.
 */

/** La saison des fêtes en cours (année du 20 décembre), ou null en dehors. `jour` : « AAAA-MM-JJ ». */
export function saisonFetes(jour: string): number | null {
  const annee = Number(jour.slice(0, 4));
  const md = jour.slice(5, 10);
  if (md >= "12-20") return annee;
  if (md <= "01-02") return annee - 1;
  return null;
}

/** Le petit mot du jour sur la carte de l'accueil. */
export function motDuJourFetes(jour: string): string {
  const md = jour.slice(5, 10);
  if (md >= "12-20" && md <= "12-23") {
    const reste = 24 - Number(md.slice(3));
    return `Plus que ${reste} jour${reste > 1 ? "s" : ""} avant le réveillon de Noël 🎄`;
  }
  if (md === "12-24") return "C’est le réveillon : profite de chaque instant 🎄";
  if (md === "12-25") return "Joyeux Noël 🎁";
  if (md >= "12-26" && md <= "12-30") return "Entre les fêtes : on souffle et on se fait du bien 🌿";
  if (md === "12-31") return "Bon réveillon ✨";
  return "Belle et douce année à toi 🥂";
}

export type RubriqueFetes = { titre: string; emoji: string; conseils: string[] };

/** Mes repères pour vivre les fêtes sereinement : sans culpabilité, sans « rattrapage ». */
export const REPERES_FETES: RubriqueFetes[] = [
  {
    titre: "Avant le repas",
    emoji: "🌅",
    conseils: [
      "Ne saute pas les repas de la journée pour « garder de la place » : tu arriverais affamée et tu savourerais moins.",
      "Un petit-déjeuner et un déjeuner simples, avec des protéines et des légumes, suffisent largement.",
      "Bois de l’eau dans la journée, surtout si tu sais qu’il y aura du champagne ou du vin le soir.",
      "Une balade ou une séance express le matin, c’est un vrai cadeau pour ton énergie (et ton humeur).",
    ],
  },
  {
    titre: "Pendant le repas",
    emoji: "🥂",
    conseils: [
      "Fais le tour du buffet ou de la table avant de te servir, puis choisis ce qui te fait vraiment envie.",
      "Savoure : pose ta fourchette entre deux bouchées, discute, ris. Le repas est aussi un moment de partage.",
      "Écoute ta faim : tu as le droit de laisser un peu dans ton assiette, et le droit de te resservir si tu as encore faim.",
      "Un verre d’eau entre deux verres d’alcool, c’est simple et ça change tout le lendemain.",
      "Le dessert n’est pas « interdit » : si tu en as envie, prends-le et déguste-le, sans culpabiliser.",
    ],
  },
  {
    titre: "Le lendemain",
    emoji: "☀️",
    conseils: [
      "Pas de « rattrapage », pas de jeûne punitif : tu reprends simplement tes repas habituels.",
      "Mise sur des repas simples, avec des légumes, des protéines et de l’eau : ton corps sait très bien s’équilibrer.",
      "Bouge en douceur : une marche au grand air ou une séance de mobilité aide à digérer et fait du bien au moral.",
      "Ne monte pas sur la balance au lendemain d’un repas de fête : ce chiffre ne veut rien dire (eau, sel, digestion).",
    ],
  },
  {
    titre: "Entre deux fêtes",
    emoji: "🌿",
    conseils: [
      "Garde ton rythme de repas et de sommeil autant que possible : c’est lui qui te porte.",
      "Prépare des repas simples d’avance (soupes, bowls, salades complètes) pour ne pas grignoter faute de temps.",
      "Les restes du réveillon ? Associe-les à des légumes pour en faire un vrai repas équilibré.",
      "Accorde-toi du repos : les fêtes, c’est aussi fatiguant. Dormir fait partie de ton équilibre.",
    ],
  },
];

/** Le mini-défi des fêtes : à cocher, sans aucun chiffre. */
export const DEFI_FETES: { id: string; texte: string }[] = [
  { id: "balade", texte: "Faire une balade digestive après un repas de fête" },
  { id: "eau", texte: "Boire un verre d’eau entre chaque verre d’alcool lors d’une soirée" },
  { id: "savourer", texte: "Savourer un dessert de fête sans culpabiliser" },
  { id: "express", texte: "Faire une séance express pendant les vacances" },
  { id: "legumes", texte: "Ajouter des légumes à un repas de restes" },
  { id: "sommeil", texte: "M’offrir une vraie nuit de sommeil (ou une sieste !)" },
  { id: "moment", texte: "Prendre un moment rien que pour moi" },
  { id: "gratitude", texte: "Noter 3 choses qui m’ont rendue heureuse pendant les fêtes" },
];

/** Recettes de la sélection festive (titres des recettes de départ), par moment du repas. */
export const RECETTES_FETES: { moment: string; titres: string[] }[] = [
  {
    moment: "Pour l’apéro ou l’entrée",
    titres: [
      "Galettes de riz, saumon fumé & chèvre frais",
      "Roulés de jambon, chèvre frais & galettes de riz",
      "Tartine saumon fumé, chèvre frais & concombre",
      "Velouté de butternut, tartines chèvre & bresaola",
    ],
  },
  {
    moment: "Pour le plat de fête",
    titres: [
      "Filet mignon, purée de panais & haricots verts",
      "Saumon au four, patate douce & haricots verts",
      "Truite au four, pommes de terre & brocolis, sauce aneth",
      "Risotto crémeux aux champignons & poulet",
    ],
  },
  {
    moment: "Pour le dessert",
    titres: ["Mousse chocolat-skyr & framboises", "Pomme au four, skyr & noix", "Mug cake chocolat"],
  },
  {
    moment: "Entre deux fêtes, tout simple",
    titres: [
      "Bouillon asiatique au poulet & pak choï",
      "Minestrone au jambon & parmesan",
      "Salade tiède de lentilles, betterave & chèvre",
      "Smoothie vert kiwi, banane & épinards",
    ],
  },
];

/** Séances express conseillées pendant les fêtes (titres des séances de départ). */
export const SEANCES_FETES = [
  "Marche active dans le salon",
  "Mobilité hanches & dos",
  "Réveil tout en douceur",
  "Cardio sans sauts",
  "Circuit chambre d’hôtel",
];

/** Saison affichée : la vraie période, ou toujours pendant les tests automatiques (FETES_TOUJOURS=1). */
export function saisonAffichee(jour: string, forcer = process.env.FETES_TOUJOURS === "1"): number | null {
  return saisonFetes(jour) ?? (forcer ? Number(jour.slice(0, 4)) : null);
}

const normaliser = (t: string) => t.toLocaleLowerCase("fr").replace(/[’']/g, "'").trim();

/** La sélection festive parmi les recettes que la cliente peut ouvrir (groupes vides retirés). */
export function choisirRecettesFetes<R extends { id: string; titre: string }>(dispo: R[]): { moment: string; recettes: R[] }[] {
  const parTitre = new Map(dispo.map((r) => [normaliser(r.titre), r]));
  return RECETTES_FETES.map((g) => ({
    moment: g.moment,
    recettes: g.titres.flatMap((t) => {
      const r = parTitre.get(normaliser(t));
      return r ? [r] : [];
    }),
  })).filter((g) => g.recettes.length > 0);
}

/** Les séances express conseillées pendant les fêtes, parmi celles que la cliente voit, dans l'ordre choisi. */
export function choisirSeancesFetes<S extends { titre: string }>(dispo: S[]): S[] {
  const parTitre = new Map(dispo.map((s) => [normaliser(s.titre), s]));
  return SEANCES_FETES.flatMap((t) => {
    const s = parTitre.get(normaliser(t));
    return s ? [s] : [];
  });
}
