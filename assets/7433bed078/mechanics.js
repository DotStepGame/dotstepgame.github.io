import { boardDimensions } from "./engine.js";
import { collectionIcon } from "./icons.js";

const hasPortals = puzzle => Boolean(puzzle.portals?.length);
const hasAnchors = puzzle => puzzle.anchors?.some(frame => frame.length);
const hasJumps = puzzle => Object.values(puzzle.jumps ?? {}).some(schedule => schedule === "all" || schedule?.length)
  || puzzle.jumpTotal !== undefined;
const hasCollection = puzzle => Boolean(puzzle.collection?.cells?.length);

export function tokenClues(puzzle, color) {
  const schedule = puzzle.jumps?.[color];
  return {
    track: puzzle.tracks?.[color],
    jump: schedule === "all" || schedule?.length ? schedule : undefined,
    links: (puzzle.links ?? []).filter(link => link.colors.includes(color)),
  };
}

export function hasTokenClues(puzzle) {
  return puzzle.colors.some(color => {
    const { track, jump, links } = tokenClues(puzzle, color);
    return track || jump || links.length;
  });
}

export function collectionName(puzzle, copy, count) {
  const names = copy.collectionNames[collectionIcon(puzzle)] ?? copy.collectionNames.other;
  return names[count === 1 ? 0 : 1];
}

const fundamentals = {
  id: "fundamentals",
  icon: "fundamentals",
  has: () => true,
  color: "#b9c3d5",
  copy: copy => copy.mechanics.fundamentals,
};

const catalogue = [
  { id: "chronology", icon: "hourglass", color: "#f8de81", has: puzzle => puzzle.mode === "chronology", copy: copy => [copy.sequence.title, copy.sequence.instructions] },
  fundamentals,
  { id: "space", icon: "space", color: "#d0e0f6", has: puzzle => {
    const { rows, columns } = boardDimensions(puzzle);
    return Math.max(rows, columns) > puzzle.colors.length;
  }, copy: copy => copy.mechanics.space },
  { id: "route", icon: "route", color: "#f7bd83", has: puzzle => hasTokenClues(puzzle) || puzzle.jumpTotal !== undefined || hasCollection(puzzle), copy: copy => copy.mechanics.route },
  { id: "occupied", icon: "occupied", color: "#92d9d3", has: puzzle => puzzle.occupied?.some(frame => frame.length), copy: copy => copy.mechanics.occupied },
  { id: "tracer", icon: "tracer", color: "#c5afff", has: puzzle => puzzle.tracers?.length, copy: copy => copy.mechanics.tracers },
  { id: "portal", icon: "portal", color: "#80e69d", has: hasPortals, copy: copy => copy.mechanics.portal },
  { id: "anchor", icon: "anchor", color: "#8fcfff", has: hasAnchors, copy: copy => copy.mechanics.anchor },
  { id: "fire", icon: "flame", color: "#ff8992", has: puzzle => puzzle.burns?.some(frame => frame.length), copy: copy => copy.mechanics.fire },
  { id: "fragile", icon: "crack", color: "#dcad88", has: puzzle => puzzle.fragile?.length, copy: copy => copy.mechanics.fragile },
  { id: "jump", icon: "hop", color: "#d9ee8c", has: hasJumps, copy: copy => copy.mechanics.jump },
  ...[
    ["resonance", "parallel", "#f0a6e2"],
    ["dissonance", "opposite", "#ffabc5"],
  ].map(([relation, icon, color]) => ({
    id: relation, icon, color,
    has: puzzle => puzzle.links?.some(link => link.relation === relation),
    copy: copy => [copy.links[relation].label, copy.links[relation].description],
  })),
  { id: "collection", icon: "diamond", color: "#87dbef", has: hasCollection, copy: (copy, puzzle) => copy.mechanics.collection(collectionName(puzzle, copy)) },
  { id: "unreadable", icon: "blockedPhoto", color: "#a6aed5", has: puzzle => puzzle.missingPhoto !== undefined, copy: copy => copy.mechanics.unreadable },
];

export const mechanicTypes = catalogue.filter(type => type !== fundamentals);

function contextualMechanic(type, puzzle) {
  if (type.id === "collection") {
    return { ...type, icon: collectionIcon(puzzle), copy: copy => type.copy(copy, puzzle) };
  }
  if (type.id === "unreadable" && puzzle?.mode === "chronology") {
    return { ...type, copy: copy => copy.sequence.unreadable };
  }
  return type;
}

export function mechanicCatalogue(puzzle) {
  return catalogue.map(type => contextualMechanic(type, puzzle));
}

export function levelMechanics(puzzle) {
  return catalogue.filter(type => type.has(puzzle)).map(type => contextualMechanic(type, puzzle));
}
