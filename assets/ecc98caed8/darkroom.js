const fourColors = ["violet", "menthe", "ambre", "corail"];
const sixColors = [...fourColors, "azur", "rose"];
const eightColors = [...sixColors, "citron", "argent"];

export const darkroomLevels = [
  {
    id: "plan-rapproche",
    title: "Plan rapproché",
    difficulty: "Facile",
    size: 4,
    colors: fourColors,
    clues: [
      { 5: "menthe" },
      { 10: "ambre" },
      { 8: "violet" },
    ],
  },
  {
    id: "double-exposition",
    title: "Double exposition",
    difficulty: "Facile",
    size: 6,
    colors: sixColors,
    clues: [
      { 10: "azur", 21: "corail" },
      { 1: "ambre", 23: "violet", 32: "menthe" },
    ],
  },
  {
    id: "sur-le-negatif",
    title: "Sur le négatif",
    difficulty: "Facile",
    size: 6,
    colors: sixColors,
    clues: [
      { 5: "menthe", 27: "corail", 31: "violet" },
      { 15: "ambre", 19: "rose" },
    ],
    occupied: [[16], [30]],
  },
  {
    id: "grain-fin",
    title: "Grain fin",
    difficulty: "Intermédiaire",
    size: 8,
    colors: eightColors,
    clues: [
      { 9: "menthe", 23: "ambre", 38: "citron", 52: "argent" },
      { 10: "corail", 32: "azur", 51: "violet" },
    ],
  },
  {
    id: "trainee-de-lumiere",
    title: "Traînée de lumière",
    difficulty: "Intermédiaire",
    size: 6,
    colors: sixColors,
    clues: [
      { 3: "azur" },
      { 18: "ambre" },
      { 17: "corail", 20: "violet" },
    ],
    tracks: { menthe: { shape: "turn" } },
  },
  {
    id: "dernier-tirage",
    title: "Dernier tirage",
    difficulty: "Intermédiaire",
    size: 8,
    colors: eightColors,
    clues: [
      { 18: "argent", 25: "azur", 48: "citron" },
      { 13: "rose", 55: "corail" },
      { 1: "menthe", 61: "violet" },
    ],
    tracers: [{ label: "1", cells: [[0, 36], [2, 27]] }],
  },
];
