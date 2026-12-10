const nightColors = ["violet", "menthe", "ambre", "corail", "azur", "rose", "citron", "argent"];
const nightShift = { size: 8, difficulty: "Expert", colors: nightColors };

export const transitLevels = [
  {
    ...nightShift,
    id: "correspondance",
    title: "Dernière correspondance",
    clues: [
      { 33: "menthe" },
      { 20: "rose", 32: "azur", 59: "violet" },
      { 3: "corail", 31: "argent" },
    ],
    tracks: {
      ambre: { shape: "straight" },
      citron: { shape: "return" },
      argent: { shape: "return" },
      menthe: { shape: "turn" },
    },
  },
  {
    ...nightShift,
    id: "ombres",
    title: "Les ombres du quai",
    clues: [
      { 22: "violet" },
      { 44: "ambre", 49: "rose", 61: "menthe" },
      { 8: "argent" },
    ],
    tracks: {
      ambre: { shape: "turn" },
      argent: { shape: "return" },
      azur: { shape: "straight" },
      corail: { shape: "turn" },
    },
    occupied: [[39, 53], [0], [31]],
  },
  {
    ...nightShift,
    id: "cameras",
    title: "Caméras croisées",
    clues: [
      { 50: "ambre" },
      { 30: "azur" },
      { 21: "rose", 52: "corail" },
    ],
    tracks: {
      violet: { shape: "return", first: "east" },
      ambre: { shape: "turn" },
      argent: { shape: "straight" },
      menthe: { shape: "return" },
      azur: { shape: "return" },
    },
    occupied: [[], [48], []],
    tracers: [
      { label: "1", cells: [[0, 31], [2, 31]] },
      { label: "2", cells: [[0, 43], [1, 35]] },
    ],
  },
  {
    ...nightShift,
    id: "feux-du-quai",
    title: "Les feux du quai",
    clues: [
      { 6: "ambre", 35: "corail" },
      { 18: "rose" },
      { 41: "azur", 56: "argent" },
    ],
    tracks: {
      azur: { shape: "return", first: "west" },
      menthe: { shape: "straight" },
      violet: { shape: "turn" },
      rose: { shape: "straight" },
    },
    occupied: [[56], [29], [6]],
  },
  {
    ...nightShift,
    id: "badge-dans-la-foule",
    title: "Un badge dans la foule",
    clues: [
      { 5: "argent" },
      { 42: "corail" },
      { 20: "citron", 62: "menthe" },
    ],
    tracks: {
      violet: { shape: "straight", first: "west" },
      azur: { shape: "turn" },
      rose: { shape: "return" },
      argent: { shape: "return" },
    },
    occupied: [[62], [], [43]],
    tracers: [
      { label: "1", cells: [[0, 55], [1, 54], [2, 55]] },
      { label: "2", cells: [[0, 41], [2, 34]] },
    ],
  },
  {
    ...nightShift,
    id: "cliche-fantome",
    title: "Cliché fantôme",
    size: 6,
    colors: nightColors.slice(0, 6),
    clues: [
      { 13: "ambre", 21: "corail" },
      { 28: "rose", 35: "menthe" },
      {},
      { 0: "ambre", 15: "corail" },
    ],
    tracks: {
      menthe: { shape: "turn", first: "east", from: 0 },
      violet: { shape: "straight", from: 1 },
      rose: { shape: "return", from: 1 },
    },
    occupied: [[], [3], [], []],
    missingPhoto: 2,
  },
];
