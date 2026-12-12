import { chronologyLevels, hardcoreLevels } from "./bonuses.js";
import { darkroomLevels } from "./darkroom.js";
import { templeLevels, unretouchedLevels } from "./expert.js";
import { faultLevels } from "./faults.js";
import { fireLevels } from "./fire.js";
import { fragileLevels } from "./fragile.js";
import { impulseLevels, jumpIntroLevels } from "./impulsions.js";
import { interferenceLevels, linkIntroLevels } from "./links.js";
import { mixedLevels } from "./mixed.js";
import { anchorLevels, anchorPortalLevels, portalIntroLevels, portalLevels } from "./specials.js";
import { overloadLevels, reorderedLevels } from "./advanced.js";
import { transitLevels } from "./transit.js";
import { goldRushLevels, heistLevels, treasureLevels } from "./treasures.js";

export const colors = {
  violet: "Violet",
  menthe: "Menthe",
  ambre: "Ambre",
  corail: "Corail",
  azur: "Azur",
  rose: "Rose",
  citron: "Citron",
  argent: "Argent",
  cuivre: "Cuivre",
  charbon: "Encre",
};

const fourColors = ["violet", "menthe", "ambre", "corail"];
const sixColors = [...fourColors, "azur", "rose"];

export const tutorials = [
  {
    id: "tutoriel",
    title: "Les cases manquantes",
    step: "Placer un jeton",
    size: 4,
    colors: fourColors,
    clues: [
      { 3: "violet", 4: "menthe", 9: "ambre", 14: "corail" },
      { 8: "menthe", 15: "corail" },
    ],
    hint: "Sur la photo 2, essaie le violet en C1. Il vient de D1 et la colonne D est déjà occupée. Trouve ensuite la case de l’ambre.",
  },
  {
    id: "un-pas",
    title: "Un pas à la fois",
    step: "Suivre un déplacement",
    size: 4,
    colors: fourColors,
    clues: [
      { 2: "corail", 4: "ambre", 11: "violet" },
      { 0: "ambre", 9: "menthe" },
    ],
    hint: "Sur la première photo, le corail est en C1. Sur la deuxième, la rangée 1 est prise. Cherche la case qui reste à un pas de C1.",
  },
  {
    id: "trois-cliches",
    title: "Entre deux clichés",
    step: "Garder des hypothèses",
    size: 4,
    colors: fourColors,
    clues: [
      { 0: "ambre", 7: "corail", 10: "menthe", 13: "violet" },
      { 9: "violet" },
      { 2: "corail", 5: "ambre", 8: "violet" },
    ],
    hint: "Compare la photo du milieu aux deux autres. Tu peux poser plusieurs couleurs dans une case puis les retirer une par une.",
  },
];

const classicLevels = [
  {
    id: "premier-tirage",
    title: "Premier tirage",
    difficulty: "Facile",
    size: 4,
    colors: fourColors,
    clues: [
      { 0: "violet", 7: "menthe" },
      { 6: "ambre", 12: "corail" },
    ],
  },
  {
    id: "pas-de-cote",
    title: "Pas de côté",
    difficulty: "Facile",
    size: 4,
    colors: fourColors,
    clues: [
      { 11: "violet" },
      { 0: "ambre", 9: "menthe" },
    ],
  },
  {
    id: "contrejour",
    title: "Contrejour",
    difficulty: "Intermédiaire",
    size: 6,
    colors: sixColors,
    clues: [
      { 1: "rose", 10: "azur", 27: "ambre" },
      { 20: "corail", 31: "menthe" },
    ],
  },
  {
    id: "le-file",
    title: "Le filé",
    difficulty: "Intermédiaire",
    size: 6,
    colors: sixColors,
    clues: [
      { 7: "menthe", 21: "azur", 28: "rose" },
      { 29: "rose", 33: "corail" },
      { 2: "menthe", 12: "violet" },
    ],
  },
  {
    id: "trois-temps",
    title: "Trois temps",
    difficulty: "Difficile",
    size: 6,
    colors: sixColors,
    clues: [
      { 6: "menthe", 14: "corail", 22: "violet", 27: "ambre" },
      { 11: "rose" },
      { 17: "rose" },
    ],
  },
  {
    id: "dernier-flash",
    title: "Dernier flash",
    difficulty: "Expert",
    size: 6,
    colors: sixColors,
    clues: [
      { 16: "violet" },
      { 30: "corail" },
      { 9: "rose", 17: "azur", 20: "ambre" },
    ],
  },
];

export const worlds = [
  {
    id: "rebonds",
    title: "Clin d’œil",
    description: "Deux clichés pour reconstituer un déplacement. Les grilles passent de quatre à six couleurs.",
    levels: classicLevels.slice(0, 3),
    mode: "zen",
  },
  {
    id: "rafale",
    title: "En rafale",
    description: "Trois clichés à comparer. Chaque jeton de la photo centrale doit être à un pas des deux autres.",
    levels: classicLevels.slice(3),
    mode: "zen",
  },
  {
    id: "transit",
    title: "Transit de nuit",
    description: "Suis les indices de la palette des jetons, repère les cases occupées et retrouve la photo illisible.",
    levels: transitLevels,
    wide: true,
  },
  {
    id: "raccourcis",
    title: "Raccourcis",
    description: "Suis les jetons d’un bord à l’autre. Commence par un portail, puis reconstitue des trajets sur trois clichés.",
    levels: portalIntroLevels,
    mode: "zen",
  },
  {
    id: "ancres",
    title: "Points d’ancrage",
    description: "Déduis quels jetons gardent leur case d’un cliché au suivant.",
    levels: anchorLevels,
    mode: "zen",
  },
  {
    id: "escales",
    title: "Escales",
    description: "Suis les jetons à travers les portails et déduis où les ancres les retiennent au cliché suivant.",
    levels: anchorPortalLevels,
  },
  {
    id: "portails",
    title: "Passages",
    description: "Reconstitue les trajets à travers un, deux puis trois portails.",
    levels: portalLevels,
  },
  {
    id: "confluences",
    title: "Confluences",
    description: "Croise les trajectoires, les ancres, les portails et les badges. Deux séries ont un cliché illisible.",
    levels: mixedLevels,
    wide: true,
  },
  {
    id: "ligne-de-feu",
    title: "Ligne de feu",
    description: "Une case en feu doit rester vide au cliché suivant. Combine le feu avec les ancres, les portails et un cliché illisible.",
    levels: fireLevels,
  },
  {
    id: "lignes-de-fracture",
    title: "Lignes de fracture",
    description: "Suis les cases fissurées sur trois clichés. Une fois qu’un jeton les a occupées, elles restent vides jusqu’à la fin de la série.",
    levels: fragileLevels,
  },
  {
    id: "chambre-noire",
    title: "Pause photo",
    description: "Deux ou trois clichés à comparer à ton rythme, avec quelques indices de présence ou de déplacement.",
    levels: darkroomLevels,
    wide: true,
    mode: "zen",
  },
  {
    id: "failles-ouvertes",
    title: "Failles ouvertes",
    description: "Des cases fissurées et plus de place que de jetons. Déduis quelles rangées et colonnes restent vides sur chaque cliché.",
    levels: faultLevels,
    wide: true,
  },
  {
    id: "le-sablier",
    title: "Écoulement de sablier",
    description: "Les jetons sont déjà placés. Retrouve l’ordre des clichés en suivant leurs déplacements.",
    levels: chronologyLevels,
    mode: "bonus",
  },
  {
    id: "zone-rouge",
    title: "Zone rouge",
    description: "Des indices rares, des règles à croiser et un cliché illisible à reconstituer au dernier niveau.",
    levels: hardcoreLevels,
    mode: "hardcore",
  },
  {
    id: "petits-bonds",
    title: "Petits bonds",
    description: "Découvre le saut de deux cases, puis repère les jetons qui sautent sur certaines transitions.",
    levels: jumpIntroLevels,
    mode: "zen",
  },
  {
    id: "en-duo",
    title: "En duo",
    description: "Suis les paires de jetons qui avancent dans la même direction ou dans des directions opposées.",
    levels: linkIntroLevels,
    mode: "zen",
  },
  {
    id: "les-impulsions",
    title: "Impulsions",
    description: "Tous les jetons n’avancent pas au même rythme.",
    levels: impulseLevels,
    wide: true,
  },
  {
    id: "interferences",
    title: "Interférences",
    description: "Combine les liens et les sauts avec les ancres, les portails et les cases spéciales.",
    levels: interferenceLevels,
    wide: true,
  },
  {
    id: "surcharge",
    title: "Surcharge",
    description: "Des indices rares, des jetons liés et des sauts à suivre jusqu’aux grilles de 10 × 10.",
    levels: overloadLevels,
    mode: "hardcore",
  },
  {
    id: "temps-recompose",
    title: "Temps recomposé",
    description: "Les jetons sont déjà placés. Suis les sauts, les liens et les cases spéciales pour remettre quatre clichés dans l’ordre.",
    levels: reorderedLevels,
    mode: "bonus",
  },
  {
    id: "chasse-aux-tresors",
    title: "Chasse aux trésors",
    description: "Fais passer les jetons sur les diamants pour tous les ramasser au fil des clichés.",
    levels: treasureLevels,
    wide: true,
    mode: "zen",
  },
  {
    id: "ruee-vers-l-or",
    title: "Ruée vers l’or",
    description: "Ramasse les diamants au fil des clichés en suivant les jetons sur les ancres et à travers les portails.",
    levels: goldRushLevels,
  },
  {
    id: "le-casse-du-siecle",
    title: "Le casse du siècle",
    description: "Coordonne les jetons liés et leurs sauts pour atteindre tous les diamants sur trois clichés.",
    levels: heistLevels,
  },
  {
    id: "le-temple-perdu",
    title: "Le temple perdu",
    description: "Franchis les passages secrets, contourne les failles, reconstitue les clichés perdus et récupère tous les diamants.",
    levels: templeLevels,
    wide: true,
  },
  {
    id: "sans-retouche",
    title: "Sans retouche",
    description: "Retour aux fondamentaux. Des grilles plus vastes, davantage de clichés et des indices savamment dosés.",
    levels: unretouchedLevels,
    wide: true,
  },
];

export const puzzles = [...tutorials, ...worlds.flatMap(world => world.levels)];
export const publicGameUrl = "https://dotstepgame.github.io/";

export function tableProgress(progress) {
  return worlds.map(({ id, mode = "classic", levels }) => {
    const solved = levels.filter(level => progress.get(level.id)?.completed).length;
    return { id, mode, size: levels.length, solved, done: solved === levels.length };
  });
}

export function progressTotals(tables) {
  const totals = { solvedLevels: 0, totalLevels: 0, completedTables: 0, totalTables: tables.length };
  for (const { solved, size, done } of tables) {
    totals.solvedLevels += solved;
    totals.totalLevels += size;
    totals.completedTables += Number(done);
  }
  return totals;
}

export function puzzlePath(puzzle) {
  return puzzle.dailyDate ? `defis/${puzzle.dailyDate}/` : `jouer/${puzzle.id}/`;
}

export function puzzleSection(puzzle) {
  return worlds.find(world => world.levels.includes(puzzle))?.id ?? "apprendre";
}
