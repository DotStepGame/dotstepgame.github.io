const sixColors = ["violet", "menthe", "ambre", "corail", "azur", "rose"];
const eightColors = [...sixColors, "citron", "argent"];

export const mixedLevels = [
  {
    id: "bords-croises",
    title: "Bords croisés",
    difficulty: "Expert",
    size: 6,
    colors: sixColors,
    clues: [
      { 11: "menthe", 16: "azur" },
      { 10: "menthe", 31: "rose" },
      { 21: "corail", 35: "violet" },
    ],
    anchors: [[0, 20, 22], []],
    portals: [
      { label: "A", ends: [{ cell: 29, side: "east" }, { cell: 33, side: "south" }] },
    ],
    occupied: [[33], [], [25]],
    tracers: [
      { label: "1", cells: [[0, 0], [2, 6]] },
    ],
    tracks: {
      menthe: { shape: "turn", first: "west" },
      violet: { passages: 1 },
    },
  },
  {
    id: "a-contretemps",
    title: "À contretemps",
    difficulty: "Expert",
    size: 8,
    colors: eightColors,
    clues: [
      { 5: "argent", 57: "citron" },
      { 8: "azur", 31: "rose" },
      { 27: "violet", 34: "ambre" },
    ],
    anchors: [[8, 35, 37], []],
    portals: [
      { label: "A", ends: [{ cell: 5, side: "north" }, { cell: 57, side: "south" }] },
      { label: "B", ends: [{ cell: 62, side: "south" }, { cell: 31, side: "east" }] },
    ],
    occupied: [[8], [35], [13]],
    tracers: [
      { label: "1", cells: [[0, 50], [1, 42]] },
      { label: "2", cells: [[0, 23], [2, 23]] },
    ],
    tracks: {
      corail: { shape: "return", first: "west" },
      ambre: { shape: "straight" },
      rose: { passages: 1 },
      violet: { passages: 0 },
    },
  },
  {
    id: "angles-morts",
    title: "Angles morts",
    difficulty: "Expert",
    size: 8,
    colors: eightColors,
    clues: [
      { 21: "azur", 50: "rose" },
      { 39: "argent", 58: "ambre" },
      { 28: "corail", 51: "rose" },
    ],
    anchors: [[28, 40, 63], [23, 28, 51]],
    portals: [
      { label: "A", ends: [{ cell: 59, side: "south" }, { cell: 5, side: "north" }] },
      { label: "B", ends: [{ cell: 15, side: "east" }, { cell: 58, side: "south" }] },
    ],
    occupied: [[59], [28], [21]],
    tracers: [
      { label: "1", cells: [[0, 40], [1, 40], [2, 32]] },
      { label: "2", cells: [[0, 15], [2, 57]] },
    ],
    tracks: {
      citron: { shape: "turn", first: "south" },
      azur: { shape: "return" },
      violet: { passages: 1 },
    },
  },
  {
    id: "coupure",
    title: "Coupure",
    difficulty: "Expert",
    size: 6,
    colors: sixColors,
    clues: [
      { 11: "rose", 32: "ambre" },
      {},
      { 6: "violet", 31: "rose" },
      { 22: "azur", 30: "rose" },
    ],
    anchors: [[1, 13, 27], [], [2, 17, 25]],
    portals: [
      { label: "A", ends: [{ cell: 11, side: "east" }, { cell: 32, side: "south" }] },
    ],
    occupied: [[27], [], [17], [27]],
    tracers: [
      { label: "1", cells: [[0, 1], [2, 2], [3, 2]] },
    ],
    tracks: {
      menthe: { shape: "turn", from: 1, first: "west" },
      rose: { shape: "straight", from: 1 },
      ambre: { passages: 1 },
    },
    missingPhoto: 1,
  },
  {
    id: "contre-courant",
    title: "Contre-courant",
    difficulty: "Expert",
    size: 8,
    colors: eightColors,
    clues: [
      { 3: "citron", 22: "corail" },
      { 23: "corail", 53: "rose" },
      { 41: "azur", 54: "rose" },
      { 5: "violet", 18: "argent" },
    ],
    anchors: [[10, 28, 47], [], [15, 18, 57]],
    portals: [
      { label: "A", ends: [{ cell: 59, side: "south" }, { cell: 3, side: "north" }] },
      { label: "B", ends: [{ cell: 5, side: "north" }, { cell: 32, side: "west" }] },
      { label: "C", ends: [{ cell: 55, side: "east" }, { cell: 6, side: "north" }] },
    ],
    occupied: [[10], [40], [18], [46]],
    tracers: [
      { label: "1", cells: [[0, 32], [2, 32]] },
      { label: "2", cells: [[1, 28], [3, 28]] },
    ],
    tracks: {
      violet: { shape: "return", from: 0, first: "east", passages: 1 },
      rose: { shape: "turn", from: 1 },
      menthe: { passages: 0 },
    },
  },
  {
    id: "derniere-image",
    title: "Dernière image",
    difficulty: "Expert",
    size: 6,
    colors: sixColors,
    clues: [
      { 3: "ambre", 11: "menthe" },
      { 7: "rose", 18: "azur" },
      {},
      { 16: "menthe", 20: "azur" },
    ],
    anchors: [[5, 18, 28], [0, 17, 28], []],
    portals: [
      { label: "A", ends: [{ cell: 33, side: "south" }, { cell: 3, side: "north" }] },
      { label: "B", ends: [{ cell: 2, side: "north" }, { cell: 32, side: "south" }] },
    ],
    occupied: [[28], [28], [], [0]],
    tracers: [
      { label: "1", cells: [[0, 32], [1, 2], [3, 9]] },
    ],
    tracks: {
      corail: { shape: "turn", from: 1, first: "east", passages: 1 },
      azur: { shape: "straight", from: 1 },
    },
    missingPhoto: 2,
  },
];
