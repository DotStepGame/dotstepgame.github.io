const fourColors = ["violet", "menthe", "ambre", "corail"];
const fiveColors = [...fourColors, "azur"];
const sixColors = [...fiveColors, "rose"];
const sevenColors = [...sixColors, "citron"];

export const faultLevels = [
  {
    id: "premier-ecart",
    title: "Premier écart",
    difficulty: "Intermédiaire",
    columns: 5,
    rows: 4,
    colors: fourColors,
    clues: [
      { 4: "ambre", 12: "menthe" },
      { 11: "violet" },
      { 5: "corail", 12: "violet" },
    ],
    fragile: [16],
  },
  {
    id: "sol-ajoure",
    title: "Sol ajouré",
    difficulty: "Intermédiaire",
    columns: 5,
    rows: 5,
    colors: fourColors,
    clues: [
      { 15: "violet", 23: "ambre" },
      { 9: "menthe", 12: "corail" },
      { 7: "corail", 23: "ambre" },
    ],
    fragile: [4, 7],
  },
  {
    id: "appuis-precaires",
    title: "Appuis précaires",
    difficulty: "Difficile",
    columns: 6,
    rows: 5,
    colors: fiveColors,
    clues: [
      { 1: "azur", 15: "ambre" },
      { 21: "violet" },
      { 1: "corail", 29: "menthe" },
    ],
    fragile: [6, 22],
    occupied: [[22], [], [6]],
    tracks: { ambre: { shape: "return", first: "west" } },
  },
  {
    id: "porte-a-faux",
    title: "En porte-à-faux",
    difficulty: "Expert",
    columns: 6,
    rows: 7,
    colors: fiveColors,
    clues: [
      { 28: "azur", 30: "corail" },
      { 1: "menthe", 9: "violet" },
      { 16: "ambre", 24: "corail" },
    ],
    fragile: [23],
    anchors: [[1, 14], [16, 24]],
    occupied: [[1], [], [7]],
    tracks: {
      azur: { shape: "turn", first: "north" },
      corail: { anchorCount: 1 },
      ambre: { anchorCount: 0 },
    },
  },
  {
    id: "ligne-de-rupture",
    title: "Ligne de rupture",
    difficulty: "Expert",
    columns: 8,
    rows: 7,
    colors: sixColors,
    clues: [
      { 11: "azur", 23: "corail", 40: "rose" },
      { 37: "violet", 44: "menthe" },
      { 23: "corail", 27: "azur", 38: "violet" },
    ],
    fragile: [52],
    burns: [[], [0]],
    portals: [
      { label: "A", ends: [{ cell: 40, side: "west" }, { cell: 1, side: "north" }] },
    ],
    tracers: [{ label: "1", cells: [[0, 6], [2, 13]] }],
    tracks: {
      ambre: { shape: "turn", first: "south", passages: 0 },
      rose: { passages: 1 },
    },
  },
  {
    id: "effondrement",
    title: "Effondrement",
    difficulty: "Expert",
    columns: 8,
    rows: 8,
    colors: sevenColors,
    clues: [
      { 7: "rose", 8: "menthe" },
      { 17: "violet", 35: "citron" },
      { 29: "azur", 38: "ambre", 60: "corail" },
    ],
    fragile: [7],
    burns: [[], [23]],
    anchors: [[17, 18, 46], [29, 36]],
    portals: [
      { label: "A", ends: [{ cell: 16, side: "west" }, { cell: 15, side: "east" }] },
      { label: "B", ends: [{ cell: 58, side: "south" }, { cell: 8, side: "west" }] },
    ],
    occupied: [[46], [52], [43]],
    tracers: [
      { label: "1", cells: [[0, 17], [2, 9]] },
      { label: "2", cells: [[0, 28], [1, 29]] },
    ],
    tracks: {
      corail: { shape: "turn", first: "east" },
      menthe: { passages: 1 },
      ambre: { passages: 0 },
      azur: { anchorCount: 1 },
      citron: { anchorCount: 0 },
    },
  },
];
