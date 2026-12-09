const sevenColors = ["violet", "menthe", "ambre", "corail", "azur", "rose", "citron"];
const eightColors = [...sevenColors, "argent"];

export const overloadLevels = [
  {
    id: "champ-instable",
    title: "Champ instable",
    difficulty: "Expert",
    size: 8,
    colors: sevenColors,
    clues: [
      {"10": "menthe", "16": "rose"},
      {"61": "corail"},
      {"18": "menthe", "24": "rose"},
    ],
    links: [
      { colors: ["violet", "azur"], relation: "resonance" },
      { colors: ["ambre", "corail"], relation: "dissonance" },
    ],
    jumps: {
      violet: "all",
      azur: [0],
      rose: [1],
    },
    anchors: [[], [18], []],
    tracers: [
      {"label": 1, "cells": [[0, 39], [2, 46]]},
    ],
    fragile: [8, 10, 27, 33, 47],
    tracks: {
      corail: {"shape": "return"},
      menthe: {"anchorCount": 1},
    },
    occupied: [[49], [], [5]],
  },
  {
    id: "ondes-de-choc",
    title: "Ondes de choc",
    difficulty: "Hardcore",
    size: 8,
    colors: sevenColors,
    clues: [
      {"18": "corail", "41": "rose"},
      {"46": "azur"},
      {"40": "ambre"},
    ],
    links: [
      { colors: ["violet", "azur"], relation: "resonance" },
      { colors: ["ambre", "corail"], relation: "dissonance" },
      { colors: ["menthe", "rose"], relation: "dissonance" },
    ],
    jumpTotal: 4,
    anchors: [[36], [], []],
    portals: [
      {"label": "A", "ends": [{"cell": 0, "side": "north"}, {"cell": 48, "side": "west"}]},
    ],
    tracers: [
      {"label": 1, "cells": [[0, 13], [2, 13]]},
    ],
    fragile: [34, 40, 46, 54],
    burns: [[27, 18], [26, 5], []],
    tracks: {
      ambre: {"passages": 1},
      citron: {"anchorCount": 1},
    },
    occupied: [[], [11], [3]],
  },
  {
    id: "saturation",
    title: "Saturation",
    difficulty: "Hardcore",
    size: 10,
    colors: eightColors,
    clues: [
      {"86": "corail", "93": "ambre"},
      {"62": "rose"},
      {"35": "violet"},
    ],
    links: [
      { colors: ["violet", "azur"], relation: "resonance" },
      { colors: ["ambre", "rose"], relation: "dissonance" },
      { colors: ["corail", "menthe"], relation: "resonance" },
    ],
    jumps: {
      violet: [0],
      azur: "all",
      menthe: [1],
    },
    anchors: [[], [58], []],
    portals: [
      {"label": "A", "ends": [{"cell": 93, "side": "south"}, {"cell": 10, "side": "west"}]},
    ],
    tracers: [
      {"label": 1, "cells": [[0, 39], [2, 49]]},
    ],
    fragile: [1, 25, 29, 35, 45, 48],
    burns: [[86, 72], [62, 76], []],
    tracks: {
      ambre: {"passages": 1},
      citron: {"anchorCount": 1},
    },
    occupied: [[0, 67], [], [67]],
  },
];

export const reorderedLevels = [
  {
    id: "images-croisees",
    title: "Images croisées",
    difficulty: "Expert",
    size: 8,
    colors: sevenColors,
    clues: [
      {"5": "corail", "15": "ambre", "17": "menthe", "30": "azur", "34": "violet", "43": "rose", "52": "citron"},
      {"12": "corail", "17": "menthe", "30": "azur", "34": "violet", "43": "rose", "48": "ambre", "61": "citron"},
      {"7": "ambre", "13": "corail", "25": "menthe", "35": "rose", "46": "azur", "50": "violet", "60": "citron"},
      {"7": "ambre", "13": "corail", "16": "menthe", "35": "rose", "46": "azur", "50": "violet", "60": "citron"},
    ],
    links: [
      { colors: ["violet", "azur"], relation: "resonance" },
      { colors: ["ambre", "corail"], relation: "dissonance" },
    ],
    jumps: {
      violet: "all",
      azur: "all",
    },
    portals: [
      {"label": "A", "ends": [{"cell": 48, "side": "west"}, {"cell": 7, "side": "north"}]},
    ],
    tracks: {
      ambre: {"passages": 1},
    },
    mode: "chronology",
    burns: [[], [25], [], []],
  },
  {
    id: "memoire-du-feu",
    title: "Mémoire du feu",
    difficulty: "Expert",
    size: 8,
    colors: sevenColors,
    clues: [
      {"6": "citron", "9": "rose", "21": "azur", "27": "violet", "32": "ambre", "47": "menthe", "58": "corail"},
      {"6": "citron", "10": "rose", "21": "azur", "28": "violet", "32": "ambre", "47": "menthe", "51": "corail"},
      {"7": "citron", "11": "rose", "20": "azur", "29": "violet", "33": "ambre", "46": "menthe", "50": "corail"},
      {"5": "citron", "8": "rose", "20": "azur", "26": "violet", "33": "ambre", "55": "menthe", "59": "corail"},
    ],
    links: [
      { colors: ["ambre", "azur"], relation: "dissonance" },
      { colors: ["violet", "rose"], relation: "resonance" },
    ],
    jumpTotal: 4,
    mode: "chronology",
    burns: [[], [33], [], []],
  },
  {
    id: "derniere-frequence",
    title: "Dernière fréquence",
    difficulty: "Hardcore",
    size: 10,
    colors: eightColors,
    clues: [
      {"15": "azur", "27": "corail", "34": "violet", "43": "menthe", "56": "citron", "72": "argent", "81": "rose", "98": "ambre"},
      {"3": "azur", "27": "corail", "45": "citron", "56": "violet", "64": "menthe", "72": "argent", "81": "rose", "98": "ambre"},
      {"9": "ambre", "13": "azur", "28": "corail", "36": "violet", "44": "menthe", "55": "citron", "71": "argent", "80": "rose"},
      {"5": "azur", "28": "corail", "46": "citron", "54": "violet", "63": "menthe", "71": "argent", "82": "rose", "97": "ambre"},
    ],
    links: [
      { colors: ["violet", "menthe"], relation: "resonance" },
      { colors: ["ambre", "corail"], relation: "dissonance" },
    ],
    jumps: {
      violet: "all",
      menthe: [0, 2],
      azur: [1],
    },
    portals: [
      {"label": "A", "ends": [{"cell": 9, "side": "east"}, {"cell": 98, "side": "south"}]},
    ],
    tracks: {
      ambre: {"passages": 1},
    },
    mode: "chronology",
  },
];
