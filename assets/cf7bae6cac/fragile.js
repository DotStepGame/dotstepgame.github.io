const sixColors = ["violet", "menthe", "ambre", "corail", "azur", "rose"];
const eightColors = [...sixColors, "citron", "argent"];

export const fragileLevels = [
  {
    id: "premiere-fissure",
    title: "Première fissure",
    difficulty: "Difficile",
    size: 6,
    colors: sixColors,
    clues: [
      { 13: "menthe", 29: "violet" },
      { 24: "ambre" },
      { 3: "rose", 17: "corail" },
    ],
    fragile: [8, 20],
  },
  {
    id: "sous-tension",
    title: "Sous tension",
    difficulty: "Expert",
    size: 8,
    colors: eightColors,
    clues: [
      { 4: "corail", 38: "menthe" },
      { 9: "ambre", 50: "rose" },
      { 29: "azur", 54: "citron" },
    ],
    fragile: [17, 57],
    anchors: [[29, 46, 50], [25, 29, 39]],
    occupied: [[50], [], [4]],
    tracers: [{ label: "1", cells: [[0, 8], [2, 8]] }],
    tracks: {
      violet: { shape: "return", first: "west" },
      menthe: { anchorCount: 1 },
      argent: { anchorCount: 0 },
    },
  },
  {
    id: "replique",
    title: "Réplique",
    difficulty: "Expert",
    size: 8,
    colors: eightColors,
    clues: [
      { 45: "corail", 59: "ambre" },
      { 14: "azur", 59: "citron" },
      { 31: "menthe", 41: "rose", 61: "corail" },
    ],
    fragile: [10],
    anchors: [[23, 33, 63], [16]],
    portals: [
      { label: "A", ends: [{ cell: 59, side: "south" }, { cell: 24, side: "west" }] },
    ],
    occupied: [[33], [], [16]],
    tracers: [
      { label: "1", cells: [[0, 24], [2, 51]] },
      { label: "2", cells: [[0, 23], [1, 23]] },
    ],
    tracks: {
      argent: { shape: "return", first: "north" },
      violet: { shape: "straight" },
      ambre: { passages: 1 },
      menthe: { passages: 0 },
      rose: { anchorCount: 1 },
      corail: { anchorCount: 0 },
    },
  },
];
