/**
 * Thèmes du mois automatiques : un par mois de l'année, avec un objectif par semaine.
 * Écrits pour fitw_cindy (contenu original), à la première personne, sans calcul ni objectif de poids.
 * Le 1er du mois, le thème du mois se met en place tout seul ; la coach peut le modifier ou le remplacer.
 */
export type ThemeDepart = { titre: string; intro: string; actions: [string, string, string, string] };

export const THEMES_DEPART: Record<number, ThemeDepart> = {
  1: {
    titre: "Repartir en douceur",
    intro:
      "Janvier, c’est souvent le mois des grandes résolutions… et des grandes déceptions quand on veut tout changer d’un coup. Ce mois-ci, je te propose l’inverse : une seule petite chose par semaine, que tu gardes ensuite. Pas de régime, pas de rattrapage après les fêtes : on reprend simplement de bonnes habitudes, à ton rythme.",
    actions: [
      "Choisir UNE habitude que tu veux garder cette année, et l’écrire quelque part où tu la vois",
      "Prendre un vrai petit-déjeuner (ou un vrai premier repas) chaque jour, assise",
      "Marcher 20 minutes au moins trois fois dans la semaine",
      "Te coucher à heure fixe cinq soirs sur sept",
    ],
  },
  2: {
    titre: "Le sommeil, ton meilleur allié",
    intro:
      "Quand on dort mal, tout devient plus difficile : la faim, les envies de sucre, la motivation pour bouger, l’humeur. Le sommeil n’est pas du temps perdu, c’est là que ton corps récupère. Ce mois-ci, on lui fait une vraie place.",
    actions: [
      "Fixer une heure de coucher et t’y tenir au moins cinq soirs",
      "Poser ton téléphone 30 minutes avant de dormir (hors de la chambre si tu peux)",
      "Alléger ton dîner et le prendre au moins deux heures avant de te coucher",
      "Créer ton petit rituel du soir : tisane, lecture, étirements ou respiration",
    ],
  },
  3: {
    titre: "Bouger plus au quotidien",
    intro:
      "Pas besoin de passer des heures à la salle pour que ton corps te remercie : tout ce que tu fais en dehors du sport compte énormément. Les escaliers, la marche, se lever régulièrement… Ce mois-ci, on ajoute du mouvement partout où c’est possible.",
    actions: [
      "Regarder ton nombre de pas chaque jour, sans jugement, pour connaître ton point de départ",
      "Prendre les escaliers à chaque fois que tu en as l’occasion",
      "Te lever et bouger 5 minutes toutes les heures quand tu es assise",
      "Ajouter une marche de 30 minutes le week-end, seule ou accompagnée",
    ],
  },
  4: {
    titre: "Les légumes de saison",
    intro:
      "Le printemps arrive avec plein de bonnes choses sur les étals. Les légumes, c’est ce qui rassasie, nourrit et fait du bien à ton ventre, sans prise de tête. Ce mois-ci, on en met un peu plus dans l’assiette, et on se fait plaisir avec.",
    actions: [
      "Remplir la moitié de ton assiette de légumes au déjeuner",
      "Tester un légume que tu ne cuisines jamais (ou que tu pensais ne pas aimer)",
      "Préparer une grande soupe ou une poêlée de légumes pour plusieurs repas",
      "Ajouter des légumes au dîner aussi, même en petite quantité",
    ],
  },
  5: {
    titre: "Apaiser le stress",
    intro:
      "Le stress ne se voit pas toujours, mais il se ressent partout : dans le sommeil, dans la digestion, dans les grignotages du soir. On ne peut pas tout contrôler, mais on peut apprendre à relâcher la pression un peu chaque jour. Ce mois-ci, on prend soin de ta tête autant que de ton corps.",
    actions: [
      "Faire 5 minutes de respiration lente une fois par jour (le matin ou avant de dormir)",
      "Noter chaque soir une chose qui s’est bien passée dans ta journée",
      "T’accorder une vraie pause sans écran de 15 minutes par jour",
      "Remarquer les moments où tu manges par stress, sans te juger, juste pour les repérer",
    ],
  },
  6: {
    titre: "Prendre soin de ton ventre",
    intro:
      "Ballonnements, inconfort, digestion lente… ton ventre a beaucoup de choses à te dire. Souvent, quelques gestes simples changent déjà beaucoup. Ce mois-ci, on ralentit et on écoute ce qui se passe à l’intérieur.",
    actions: [
      "Manger assise et prendre au moins 20 minutes pour ton repas",
      "Bien mâcher : poser ta fourchette entre deux bouchées",
      "Boire régulièrement dans la journée, un peu à chaque fois",
      "Noter dans ton journal comment tu digères, pour repérer ce qui te réussit",
    ],
  },
  7: {
    titre: "Un été sans pression",
    intro:
      "L’été, c’est le soleil, les apéros, les repas qui s’allongent, le rythme qui change. Et c’est très bien ! L’idée n’est pas de tout contrôler, mais de profiter en restant à l’écoute de toi. Ce mois-ci, on apprend à savourer sans culpabiliser.",
    actions: [
      "Savourer un repas plaisir en pleine conscience, sans te dire « je recommence lundi »",
      "Garder ta bouteille d’eau avec toi partout, surtout quand il fait chaud",
      "Prévoir une collation simple pour les journées dehors (fruit, oléagineux, yaourt)",
      "Bouger en t’amusant : baignade, vélo, balade, danse… ce qui te fait envie",
    ],
  },
  8: {
    titre: "Rester active en vacances",
    intro:
      "En vacances, les repères sautent et c’est normal. Pas besoin de faire tes séances comme d’habitude : l’important, c’est de continuer à bouger un peu et de garder un fil. Ce mois-ci, on garde le mouvement, en mode vacances.",
    actions: [
      "Faire une séance express de 10 minutes deux fois dans la semaine, où que tu sois",
      "Découvrir un endroit à pied plutôt qu’en voiture",
      "Garder une heure de lever à peu près régulière, même en vacances",
      "Préparer ta rentrée : noter une habitude que tu veux reprendre en septembre",
    ],
  },
  9: {
    titre: "Une rentrée organisée",
    intro:
      "La rentrée, c’est le moment idéal pour poser une organisation qui te simplifie la vie. Quand les repas sont prévus, tout devient plus facile, même les semaines chargées. Ce mois-ci, on s’organise une bonne fois pour toutes.",
    actions: [
      "Prévoir tes repas de la semaine en 10 minutes le dimanche",
      "Faire une session de batch cooking : une base de féculents, des légumes, une protéine",
      "Préparer tes déjeuners à emporter au moins trois jours dans la semaine",
      "Bloquer tes séances de sport dans ton agenda, comme un rendez-vous",
    ],
  },
  10: {
    titre: "Faire le plein d’énergie",
    intro:
      "Les journées raccourcissent et la fatigue se fait parfois sentir. L’énergie se construit au quotidien : dans l’assiette, avec le sommeil et avec le mouvement. Ce mois-ci, on recharge les batteries.",
    actions: [
      "Ajouter une source de protéines à ton petit-déjeuner",
      "Sortir prendre la lumière du jour au moins 15 minutes par jour",
      "Prévoir une collation pour éviter le coup de barre de l’après-midi",
      "Noter ton énergie dans ton journal chaque soir et repérer ce qui la fait monter",
    ],
  },
  11: {
    titre: "Garder le moral en hiver",
    intro:
      "Quand il fait gris et froid, on a vite envie de rester sous la couette. C’est le moment de prendre encore plus soin de toi, avec douceur. Ce mois-ci, on cultive ce qui te fait du bien, dans ta tête et dans ton corps.",
    actions: [
      "Cuisiner un plat réconfortant et équilibré que tu adores",
      "Bouger même quand il fait moche : une séance express à la maison suffit",
      "Prévoir un moment pour toi chaque semaine, rien que pour toi",
      "Partager une victoire dans la communauté (même toute petite)",
    ],
  },
  12: {
    titre: "Des fêtes sereines",
    intro:
      "Les fêtes, ce sont des moments précieux avec ceux qu’on aime, et la nourriture en fait partie. Pas question de les gâcher avec de la culpabilité ! Ce mois-ci, on profite pleinement, tout en gardant quelques repères qui font du bien.",
    actions: [
      "Choisir ce qui te fait vraiment envie dans un repas de fête, et le savourer",
      "Garder des repas simples et légers entre les repas de fête",
      "Bouger le lendemain d’un repas copieux : une marche suffit, sans « compenser »",
      "Écrire trois choses dont tu es fière cette année",
    ],
  },
};

/** Le thème automatique d'un mois (AAAA-MM-JJ). */
export function themePourMois(mois: string): ThemeDepart {
  const m = Number(mois.slice(5, 7));
  return THEMES_DEPART[m >= 1 && m <= 12 ? m : 1];
}
