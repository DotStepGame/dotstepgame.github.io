const sixColors = ["violet", "menthe", "ambre", "corail", "azur", "rose"];
const eightColors = [...sixColors, "citron", "argent"];

export const fireLevels = [
  {
    id: "point-chaud",
    title: "Point chaud",
    difficulty: "Difficile",
    size: 6,
    colors: sixColors,
    clues: [
      { 4: "corail", 19: "violet" },
      { 32: "ambre" },
      { 4: "corail", 31: "ambre" },
    ],
    anchors: [[6, 16, 21, 32], [6, 23, 24, 31]],
    burns: [[24, 25], []],
    tracks: {
      menthe: { anchorCount: 1 },
      azur: { anchorCount: 0 },
    },
  },
  {
    id: "contre-feu",
    title: "Contre-feu",
    difficulty: "Expert",
    size: 8,
    colors: eightColors,
    clues: [
      { 11: "azur" },
      { 15: "argent", 37: "rose" },
      { 40: "citron" },
    ],
    anchors: [[6, 26, 37], [26, 52, 58]],
    burns: [[], [11]],
    portals: [
      { label: "A", ends: [{ cell: 1, side: "north" }, { cell: 16, side: "west" }] },
      { label: "B", ends: [{ cell: 15, side: "east" }, { cell: 3, side: "north" }] },
    ],
    occupied: [[37], [], [26]],
    tracers: [
      { label: "1", cells: [[0, 1], [2, 17]] },
      { label: "2", cells: [[0, 26], [1, 26]] },
    ],
    tracks: {
      ambre: { shape: "turn", first: "south" },
      violet: { passages: 1 },
      corail: { passages: 0 },
      menthe: { anchorCount: 1 },
      argent: { anchorCount: 0 },
    },
  },
  {
    id: "derniere-braise",
    title: "Dernière braise",
    difficulty: "Expert",
    size: 8,
    colors: eightColors,
    clues: [
      { 23: "menthe", 48: "argent" },
      { 16: "menthe", 39: "argent" },
      {},
      { 21: "citron", 31: "menthe" },
    ],
    missingPhoto: 2,
    anchors: [[27, 28, 59], [3, 9, 59], []],
    burns: [[], [46], []],
    portals: [
      { label: "A", ends: [{ cell: 48, side: "west" }, { cell: 39, side: "east" }] },
      { label: "B", ends: [{ cell: 23, side: "east" }, { cell: 16, side: "west" }] },
    ],
    occupied: [[28], [9], [], [1]],
    tracers: [
      { label: "1", cells: [[0, 59], [1, 59], [3, 51]] },
      { label: "2", cells: [[1, 5], [3, 12]] },
    ],
    tracks: {
      azur: { shape: "turn", from: 1, first: "west" },
      violet: { shape: "straight", from: 1 },
      menthe: { passages: 2 },
      citron: { passages: 0 },
      rose: { anchorCount: 1 },
      ambre: { anchorCount: 0 },
    },
  },
];
