const sixColors = ["violet", "menthe", "ambre", "corail", "azur", "rose"];
const sevenColors = [...sixColors, "citron"];
const eightColors = [...sevenColors, "argent"];

export const linkIntroLevels = [
  {
    id: "a-l-unisson",
    title: "À l’unisson",
    difficulty: "Facile",
    size: 6,
    colors: sixColors,
    clues: [
      {"0": "azur", "7": "menthe", "17": "rose", "22": "corail", "27": "violet"},
      {"1": "azur", "6": "menthe", "23": "corail"},
    ],
    links: [
      { colors: ["violet", "menthe"], relation: "resonance" },
    ],
  },
  {
    id: "sens-opposes",
    title: "Sens opposés",
    difficulty: "Intermédiaire",
    size: 6,
    colors: sixColors,
    clues: [
      {"11": "azur", "14": "corail", "24": "ambre", "33": "violet"},
      {"27": "violet", "30": "ambre"},
      {"11": "rose", "12": "corail", "21": "menthe"},
    ],
    links: [
      { colors: ["ambre", "azur"], relation: "dissonance" },
    ],
  },
  {
    id: "deux-accords",
    title: "Deux accords",
    difficulty: "Difficile",
    size: 8,
    colors: eightColors,
    clues: [
      {"0": "corail", "22": "citron"},
      {"1": "corail", "27": "azur", "42": "ambre", "55": "menthe", "60": "violet"},
      {"2": "corail", "35": "azur", "41": "ambre"},
    ],
    links: [
      { colors: ["violet", "rose"], relation: "resonance" },
      { colors: ["corail", "citron"], relation: "dissonance" },
    ],
  },
];

export const interferenceLevels = [
  {
    id: "pas-et-bond",
    title: "Pas et bond",
    difficulty: "Difficile",
    size: 6,
    colors: sixColors,
    clues: [
      {"7": "corail", "18": "ambre", "29": "rose"},
      {"3": "menthe", "13": "corail", "24": "ambre"},
      {"19": "violet", "30": "ambre"},
    ],
    links: [
      { colors: ["violet", "azur"], relation: "resonance" },
    ],
    jumps: {
      violet: [0],
    },
    anchors: [[3], [], []],
    occupied: [[], [], [29]],
  },
  {
    id: "appuis-contraires",
    title: "Appuis contraires",
    difficulty: "Difficile",
    size: 7,
    colors: sixColors,
    clues: [
      {"5": "corail", "25": "ambre", "37": "rose", "43": "azur"},
      {"24": "ambre", "44": "azur"},
      {"20": "violet", "40": "menthe"},
    ],
    links: [
      { colors: ["violet", "azur"], relation: "dissonance" },
    ],
    jumps: {
      azur: [1],
    },
    portals: [{"label": "A", "ends": [{"cell": 14, "side": "west"}, {"cell": 13, "side": "east"}]}],
    tracks: {
      violet: {"passages": 1},
    },
    occupied: [[34], [], []],
  },
  {
    id: "point-de-fuite",
    title: "Point de fuite",
    difficulty: "Expert",
    size: 8,
    colors: eightColors,
    clues: [
      {"27": "ambre", "32": "violet", "53": "corail"},
      {"7": "citron", "14": "menthe"},
      {"6": "menthe", "18": "azur"},
    ],
    links: [
      { colors: ["violet", "menthe"], relation: "resonance" },
      { colors: ["ambre", "azur"], relation: "dissonance" },
    ],
    jumps: {
      violet: [0],
      corail: [0],
    },
    fragile: [18, 19, 20, 40, 48],
    tracers: [{"label": 1, "cells": [[0, 57], [2, 59]]}],
    tracks: {
      rose: {"shape": "turn"},
    },
  },
  {
    id: "sorties-de-phase",
    title: "Sorties de phase",
    difficulty: "Expert",
    size: 8,
    colors: sevenColors,
    clues: [
      {"6": "ambre", "11": "rose", "28": "corail", "58": "azur"},
      {"16": "violet", "31": "menthe"},
      {"23": "menthe"},
    ],
    links: [
      { colors: ["violet", "azur"], relation: "resonance" },
      { colors: ["ambre", "corail"], relation: "dissonance" },
    ],
    jumps: {
      violet: "all",
      azur: [1],
      corail: [0],
    },
    anchors: [[11], [], []],
    portals: [{"label": "A", "ends": [{"cell": 6, "side": "north"}, {"cell": 61, "side": "south"}]}],
    burns: [[41, 28], [50, 31], []],
    tracks: {
      ambre: {"passages": 1},
      rose: {"anchorCount": 1},
    },
    occupied: [[], [], [25]],
  },
  {
    id: "effet-domino",
    title: "Effet domino",
    difficulty: "Expert",
    size: 8,
    colors: sevenColors,
    clues: [
      {"58": "azur"},
      {"14": "corail", "37": "ambre", "43": "violet", "57": "azur"},
      {"48": "citron"},
    ],
    links: [
      { colors: ["violet", "menthe"], relation: "resonance" },
      { colors: ["ambre", "corail"], relation: "dissonance" },
    ],
    jumpTotal: 3,
    fragile: [14, 22, 36, 58, 59],
    burns: [[15, 45], [50, 23], []],
    tracers: [{"label": 1, "cells": [[0, 32], [2, 25]]}],
    occupied: [[6], [], []],
  },
  {
    id: "frequence-critique",
    title: "Fréquence critique",
    difficulty: "Expert",
    size: 8,
    colors: sevenColors,
    clues: [
      {"6": "ambre", "56": "citron"},
      {"26": "rose", "39": "ambre", "57": "menthe"},
      {"9": "violet"},
    ],
    links: [
      { colors: ["violet", "azur"], relation: "resonance" },
      { colors: ["ambre", "rose"], relation: "dissonance" },
    ],
    jumps: {
      violet: "all",
      corail: [0],
    },
    anchors: [[], [48], []],
    portals: [{"label": "A", "ends": [{"cell": 6, "side": "north"}, {"cell": 39, "side": "east"}]}],
    fragile: [4, 18, 20, 26, 38, 49],
    burns: [[13, 27], [5, 11], []],
    tracers: [{"label": 1, "cells": [[0, 36], [2, 21]]}],
    tracks: {
      menthe: {"shape": "turn"},
      ambre: {"passages": 1},
    },
    occupied: [[], [], [48]],
  },
];
