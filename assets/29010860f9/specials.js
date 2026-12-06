const fourColors = ["violet", "menthe", "ambre", "corail"];
const sixColors = [...fourColors, "azur", "rose"];
const eightColors = [...sixColors, "citron", "argent"];

export const anchorLevels = [
  {
    id: "temps-d-arret",
    title: "Un temps d’arrêt",
    difficulty: "Facile",
    size: 4,
    colors: fourColors,
    clues: [
      { 8: "ambre" },
      { 3: "violet", 10: "menthe" },
    ],
    anchors: [[3, 5, 15]],
    occupied: [[5], []],
  },
  {
    id: "points-fixes",
    title: "Points fixes",
    difficulty: "Intermédiaire",
    size: 6,
    colors: sixColors,
    clues: [
      { 7: "corail", 35: "violet" },
      { 4: "azur", 18: "ambre", 32: "menthe" },
    ],
    anchors: [[0, 4, 12, 18]],
  },
  {
    id: "lignes-d-attache",
    title: "Lignes d’attache",
    difficulty: "Difficile",
    size: 6,
    colors: sixColors,
    clues: [
      { 11: "menthe", 24: "azur" },
      { 17: "menthe", 25: "corail" },
      { 1: "ambre", 34: "rose" },
    ],
    anchors: [[1, 2, 34], [0, 9, 34]],
    occupied: [[34], [9], []],
  },
];

export const portalIntroLevels = [
  {
    id: "d-un-bord-a-l-autre",
    title: "D’un bord à l’autre",
    difficulty: "Facile",
    size: 4,
    colors: fourColors,
    clues: [
      { 4: "violet" },
      { 0: "menthe", 9: "ambre" },
    ],
    portals: [
      { label: "A", ends: [{ cell: 4, side: "west" }, { cell: 7, side: "east" }] },
    ],
  },
  {
    id: "deux-sorties",
    title: "Deux sorties",
    difficulty: "Intermédiaire",
    size: 6,
    colors: sixColors,
    clues: [
      { 3: "corail", 34: "menthe" },
      { 2: "ambre", 9: "rose", 31: "azur" },
    ],
    portals: [
      { label: "A", ends: [{ cell: 2, side: "north" }, { cell: 12, side: "west" }] },
      { label: "B", ends: [{ cell: 3, side: "north" }, { cell: 18, side: "west" }] },
    ],
  },
  {
    id: "porte-tournante",
    title: "Porte tournante",
    difficulty: "Difficile",
    size: 6,
    colors: sixColors,
    clues: [
      { 27: "ambre", 32: "rose" },
      { 2: "corail", 29: "azur" },
      { 16: "menthe", 18: "violet" },
    ],
    portals: [
      { label: "A", ends: [{ cell: 29, side: "east" }, { cell: 1, side: "north" }] },
      { label: "B", ends: [{ cell: 11, side: "east" }, { cell: 2, side: "north" }] },
    ],
    tracks: { corail: { passages: 2 } },
  },
];

export const portalLevels = [
  {
    id: "seuil",
    title: "Le seuil",
    difficulty: "Expert",
    size: 8,
    colors: eightColors,
    clues: [
      { 5: "menthe", 20: "corail", 51: "ambre" },
      { 2: "rose", 52: "ambre" },
      { 21: "azur", 33: "argent", 48: "violet" },
    ],
    portals: [
      { label: "A", ends: [{ cell: 5, side: "north" }, { cell: 15, side: "east" }] },
    ],
  },
  {
    id: "bifurcation",
    title: "Bifurcation",
    difficulty: "Expert",
    size: 8,
    colors: eightColors,
    clues: [
      { 15: "citron", 44: "violet", 51: "argent" },
      { 36: "violet", 41: "ambre" },
      { 13: "rose", 16: "menthe" },
    ],
    portals: [
      { label: "A", ends: [{ cell: 6, side: "north" }, { cell: 55, side: "east" }] },
      { label: "B", ends: [{ cell: 2, side: "north" }, { cell: 58, side: "south" }] },
    ],
    tracks: {
      azur: { passages: 1 },
      citron: { passages: 0 },
    },
  },
  {
    id: "relais-croises",
    title: "Relais croisés",
    difficulty: "Expert",
    size: 8,
    colors: eightColors,
    clues: [
      { 49: "azur" },
      { 4: "corail", 21: "violet", 25: "rose" },
      { 39: "menthe", 59: "argent" },
    ],
    portals: [
      { label: "A", ends: [{ cell: 39, side: "east" }, { cell: 62, side: "south" }] },
      { label: "B", ends: [{ cell: 5, side: "north" }, { cell: 15, side: "east" }] },
      { label: "C", ends: [{ cell: 32, side: "west" }, { cell: 59, side: "south" }] },
    ],
    occupied: [[59], [], [22]],
    tracks: {
      menthe: { passages: 2 },
      ambre: { passages: 1 },
    },
  },
];

export const anchorPortalLevels = [
  {
    id: "courte-escale",
    title: "Courte escale",
    difficulty: "Intermédiaire",
    size: 4,
    colors: fourColors,
    clues: [
      { 7: "menthe" },
      { 4: "corail", 15: "ambre" },
    ],
    portals: [
      { label: "A", ends: [{ cell: 2, side: "north" }, { cell: 7, side: "east" }] },
    ],
    anchors: [[9, 13]],
    occupied: [[9], []],
  },
  {
    id: "relais-fixe",
    title: "Relais fixe",
    difficulty: "Difficile",
    size: 6,
    colors: sixColors,
    clues: [
      { 5: "menthe", 18: "rose" },
      { 16: "violet", 24: "ambre" },
      { 14: "corail", 27: "azur" },
    ],
    portals: [
      { label: "A", ends: [{ cell: 1, side: "north" }, { cell: 18, side: "west" }] },
    ],
    anchors: [[11, 33], [1, 11, 28]],
    occupied: [[], [1], []],
  },
  {
    id: "point-de-bascule",
    title: "Point de bascule",
    difficulty: "Expert",
    size: 8,
    colors: eightColors,
    clues: [
      { 31: "argent", 46: "violet" },
      { 4: "corail", 16: "menthe", 33: "citron" },
      { 18: "rose", 59: "ambre" },
    ],
    portals: [
      { label: "A", ends: [{ cell: 59, side: "south" }, { cell: 4, side: "north" }] },
      { label: "B", ends: [{ cell: 1, side: "north" }, { cell: 16, side: "west" }] },
    ],
    anchors: [[10, 53, 57, 61], [19, 44, 53, 59]],
    occupied: [[10], [], []],
    tracks: {
      ambre: { passages: 1, anchorCount: 1 },
      violet: { passages: 0 },
    },
  },
];
