const palette = ["violet", "menthe", "ambre", "corail", "azur", "rose", "citron", "argent", "cuivre", "charbon"];

function expert(id, title, size, clues, mechanics) {
  return { id, title, difficulty: "Expert", size, clues, colors: palette.slice(0, size), ...mechanics };
}

export const templeLevels = [
  expert("seuil-interdit", "Le seuil interdit", 6, [
    { 5: "rose", 21: "menthe" },
    { 7: "ambre", 20: "corail" },
    { 23: "violet" },
  ], {
    occupied: [[6], [30], [3]],
    fragile: [3, 18, 20, 27, 33],
    collection: { cells: [14, 16, 27, 31] },
  }),
  expert("salle-des-idoles", "La salle des idoles", 8, [
    { 16: "rose", 51: "argent", 57: "menthe" },
    { 6: "corail", 12: "violet" },
    { 31: "ambre", 35: "azur" },
  ], {
    previousPhotoCount: 2,
    occupied: [[6, 13], [45], [20]],
    anchors: [[6, 39, 45], [], []],
    fragile: [12, 26, 45, 48, 50],
    collection: { cells: [17, 27, 44, 50, 56] },
  }),
  expert("galeries-secretes", "Les galeries secrètes", 6, [
    { 2: "rose" },
    { 5: "menthe", 12: "azur" },
    { 15: "violet", 29: "ambre" },
  ], {
    occupied: [[34], [8], [18]],
    portals: [{ label: "A", ends: [{ cell: 18, side: "west" }, { cell: 31, side: "south" }] }],
    fragile: [5, 9, 13, 17, 29],
    collection: { cells: [4, 13, 27, 28, 32] },
  }),
  expert("chambre-des-echos", "La chambre des échos", 8, [
    { 34: "rose" },
    { 8: "argent", 35: "menthe", 49: "corail" },
    { 13: "azur", 39: "citron", 52: "ambre" },
  ], {
    occupied: [[27, 49], [26], [43]],
    anchors: [[0, 8, 49], [12, 26], []],
    portals: [{ label: "A", ends: [{ cell: 62, side: "south" }, { cell: 39, side: "east" }] }],
    collection: { cells: [6, 16, 21, 44, 57, 62] },
  }),
  expert("sanctuaire-oublie", "Le sanctuaire oublié", 8, [
    { 48: "violet" },
    {},
    { 6: "menthe", 24: "ambre", 63: "argent" },
    { 11: "rose", 29: "azur", 50: "citron" },
  ], {
    occupied: [[6, 47], [], [51], [7]],
    anchors: [[25, 51, 59], [], [0, 20, 41], []],
    fragile: [14, 23, 29, 47, 55, 60],
    collection: { cells: [10, 14, 20, 25, 37, 41] },
    missingPhoto: 1,
  }),
  expert("dernier-joyau", "Le dernier joyau", 10, [
    { 36: "corail", 94: "menthe" },
    { 19: "argent", 42: "ambre", 70: "cuivre" },
    { 6: "violet", 13: "charbon", 58: "rose", 71: "citron", 94: "menthe" },
  ], {
    occupied: [[18, 22], [6, 58], [47]],
    anchors: [[56, 61], [6, 30, 58], []],
    portals: [{ label: "A", ends: [{ cell: 79, side: "east" }, { cell: 95, side: "south" }] }],
    fragile: [5, 13, 36, 47, 67, 85, 98],
    collection: { cells: [23, 29, 37, 43, 60, 61, 84, 95] },
  }),
];

export const unretouchedLevels = [
  expert("grand-angle", "Le grand angle", 10, [
    { 31: "menthe", 54: "argent", 97: "citron" },
    { 23: "ambre", 55: "charbon", 69: "violet" },
    { 19: "rose", 77: "cuivre", 80: "corail" },
  ], { previousPhotoCount: 2 }),
  expert("profondeur-de-champ", "La profondeur de champ", 8, [
    { 26: "rose", 37: "ambre", 60: "menthe" },
    { 8: "citron", 31: "argent", 52: "corail" },
    { 7: "azur", 60: "menthe" },
  ]),
  expert("instant-decisif", "L’instant décisif", 10, [
    { 0: "corail", 65: "charbon", 91: "menthe" },
    { 8: "ambre", 56: "cuivre", 77: "argent" },
    { 38: "violet", 46: "rose", 80: "azur" },
  ], { previousPhotoCount: 2 }),
  expert("plan-sequence", "Le plan-séquence", 8, [
    { 31: "azur", 37: "rose", 40: "argent" },
    { 10: "ambre" },
    { 21: "corail", 51: "menthe" },
    { 22: "corail", 32: "violet" },
  ]),
  expert("hors-champ", "Hors champ", 8, [
    { 12: "azur", 41: "violet" },
    { 7: "citron", 36: "argent", 56: "ambre" },
    {},
    { 39: "menthe", 43: "argent", 60: "corail" },
  ], {
    missingPhoto: 2,
  }),
  expert("dernier-instant", "Le dernier instant", 10, [
    { 18: "violet", 34: "ambre", 85: "argent" },
    { 12: "corail", 39: "citron", 87: "rose" },
    { 38: "citron", 46: "menthe", 50: "azur", 92: "charbon" },
  ]),
];
