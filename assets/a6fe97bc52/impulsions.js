export const jumpIntroLevels = [
  {
    id: "premier-bond",
    title: "Premier bond",
    difficulty: "Facile",
    size: 6,
    colors: ["violet", "menthe", "ambre", "corail", "azur"],
    clues: [
      {"5": "ambre", "21": "menthe", "28": "corail", "31": "violet"},
      {"0": "azur", "15": "menthe", "34": "corail"},
    ],
    jumps: {
      violet: "all",
    },
  },
  {
    id: "en-deux-temps",
    title: "En deux temps",
    difficulty: "Intermédiaire",
    size: 6,
    colors: ["violet", "menthe", "ambre", "corail", "azur", "rose"],
    clues: [
      {"2": "azur", "16": "violet", "18": "rose"},
      {"10": "violet", "13": "corail", "23": "menthe", "24": "rose", "32": "ambre"},
      {"5": "azur", "25": "rose"},
    ],
    jumps: {
      violet: [1],
      azur: [1],
    },
  },
  {
    id: "cadences-croisees",
    title: "Cadences croisées",
    difficulty: "Difficile",
    size: 8,
    colors: ["violet", "menthe", "ambre", "corail", "azur", "rose", "citron", "argent"],
    clues: [
      {"0": "citron", "28": "argent", "38": "rose", "63": "corail"},
      {"8": "citron", "30": "rose", "35": "azur", "55": "corail"},
      {"3": "menthe", "22": "rose"},
    ],
    jumps: {
      violet: "all",
      azur: [0],
      corail: [1],
    },
  },
];

export const impulseLevels = [
  {
    id: "premier-elan",
    title: "Premier élan",
    difficulty: "Intermédiaire",
    size: 6,
    colors: ["violet", "menthe", "ambre", "corail", "azur", "rose"],
    clues: [
      {"1": "menthe", "6": "violet", "34": "azur"},
      {"8": "ambre", "28": "rose"},
    ],
    jumps: {
      violet: "all",
    },
    anchors: [[1], []],
    occupied: [[29], [15]],
  },
  {
    id: "double-cadence",
    title: "Double cadence",
    difficulty: "Difficile",
    size: 8,
    colors: ["violet", "menthe", "ambre", "corail", "azur", "rose", "citron", "argent"],
    clues: [
      {"5": "rose", "11": "corail", "18": "ambre", "28": "azur", "47": "argent", "57": "menthe"},
      {"13": "rose", "17": "ambre", "30": "citron"},
      {"34": "violet"},
    ],
    jumps: {
      violet: "all",
      azur: "all",
    },
  },
  {
    id: "sauts-anonymes",
    title: "Sauts anonymes",
    difficulty: "Expert",
    size: 8,
    colors: ["violet", "menthe", "ambre", "corail", "azur", "rose", "citron", "argent"],
    clues: [
      {"8": "violet", "57": "menthe"},
      {"12": "azur", "38": "argent", "41": "ambre"},
      {"3": "corail", "54": "citron", "60": "menthe"},
    ],
    jumpTotal: 4,
    occupied: [[], [24], [23]],
  },
  {
    id: "appuis-dephases",
    title: "Appuis déphasés",
    difficulty: "Expert",
    size: 8,
    colors: ["violet", "menthe", "ambre", "corail", "azur", "rose", "citron", "argent"],
    clues: [
      {"14": "citron"},
      {"10": "ambre", "35": "corail", "44": "azur"},
      {"2": "ambre", "45": "rose", "55": "argent"},
    ],
    jumps: {
      violet: [0],
      azur: [1],
    },
    anchors: [[1], [35], []],
    burns: [[32, 27], [63], []],
    tracers: [
      {"label": 1, "cells": [[0, 14], [2, 30]]},
    ],
    tracks: {
      ambre: {"shape": "straight"},
    },
    occupied: [[27], [], [9]],
  },
  {
    id: "bond-de-faille",
    title: "Bond de faille",
    difficulty: "Expert",
    size: 8,
    colors: ["violet", "menthe", "ambre", "corail", "azur", "rose", "citron", "argent"],
    clues: [
      {"47": "argent"},
      {"4": "azur", "25": "menthe"},
      {"11": "ambre", "20": "azur", "29": "citron"},
    ],
    jumps: {
      violet: "all",
      azur: [1],
    },
    anchors: [[25], [], []],
    portals: [
      {"label": "A", "ends": [{"cell": 61, "side": "south"}, {"cell": 55, "side": "east"}]},
    ],
    burns: [[8, 47], [55], []],
    fragile: [46, 54, 55, 58, 61],
    tracers: [
      {"label": 1, "cells": [[0, 51], [2, 58]]},
    ],
    tracks: {
      argent: {"shape": "return"},
      rose: {"passages": 1},
    },
    occupied: [[18, 0], [], []],
  },
  {
    id: "point-de-reception",
    title: "Point de réception",
    difficulty: "Expert",
    size: 6,
    colors: ["violet", "menthe", "ambre", "corail", "azur", "rose"],
    clues: [
      {"23": "rose", "26": "ambre"},
      {"12": "violet"},
      {"14": "violet"},
      {"18": "menthe"},
    ],
    jumps: {
      violet: "all",
      azur: [1],
    },
    anchors: [[], [], [18], []],
    portals: [
      {"label": "A", "ends": [{"cell": 23, "side": "east"}, {"cell": 2, "side": "north"}]},
    ],
    burns: [[6, 34, 23], [27, 12], [14, 33], []],
    fragile: [0, 14, 23, 28, 33, 35],
    tracers: [
      {"label": 1, "cells": [[0, 9], [3, 17]]},
    ],
    tracks: {
      ambre: {"shape": "turn", "from": 1},
      rose: {"passages": 1},
      menthe: {"anchorCount": 1},
    },
    occupied: [[13], [], [], [7]],
  },
];
