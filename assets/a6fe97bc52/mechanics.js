import { tutorials } from "./campaign.js";
import { boardDimensions } from "./engine.js";
import { collectionIcon } from "./icons.js";

const specialMoves = new Set(["portal", "anchor", "jump"]);

export const fundamentalRules = [
  ["single-step", "singleStep", (_puzzle, special) => special.every(type => !specialMoves.has(type.id))],
  ["one-per-row", "onePerRow", puzzle => boardDimensions(puzzle).rows === puzzle.colors.length],
  ["one-per-column", "onePerColumn", puzzle => boardDimensions(puzzle).columns === puzzle.colors.length],
  ["one-per-color", "onePerColor", () => true],
].map(([id, icon, applies]) => ({ id, icon, applies, color: "#b9c3d5", copy: copy => copy.mechanics[icon] }));

export const mechanicTypes = [
  { id: "route", icon: "route", color: "#f7bd83", has: puzzle => Object.values(puzzle.tracks ?? {}).some(track => track.shape || track.first), copy: copy => copy.mechanics.route },
  { id: "occupied", icon: "occupied", color: "#92d9d3", has: puzzle => puzzle.occupied?.some(frame => frame.length), copy: copy => copy.guide.occupied },
  { id: "tracer", icon: "tracer", color: "#c5afff", has: puzzle => puzzle.tracers?.length, copy: copy => copy.guide.tracers },
  { id: "portal", icon: "portal", color: "#80e69d", has: puzzle => puzzle.portals?.length, copy: copy => copy.guide.portalRule },
  { id: "anchor", icon: "anchor", color: "#8fcfff", has: puzzle => puzzle.anchors?.some(frame => frame.length), copy: copy => [copy.guide.anchorRule[0], copy.guide.anchorRule[1] + " " + copy.guide.plainAnchor[1]] },
  { id: "fire", icon: "flame", color: "#ff8992", has: puzzle => puzzle.burns?.some(frame => frame.length), copy: copy => copy.guide.fireRule },
  { id: "fragile", icon: "crack", color: "#dcad88", has: puzzle => puzzle.fragile?.length, copy: copy => copy.guide.fragileRule },
  { id: "space", icon: "space", color: "#d0e0f6", has: puzzle => {
    const { rows, columns } = boardDimensions(puzzle);
    return Math.max(rows, columns) > puzzle.colors.length;
  }, copy: copy => copy.mechanics.space },
  { id: "unreadable", icon: "blockedPhoto", color: "#a6aed5", has: puzzle => puzzle.missingPhoto !== undefined, copy: copy => copy.mechanics.unreadable },
  { id: "chronology", icon: "hourglass", color: "#f8de81", has: puzzle => puzzle.mode === "chronology", copy: copy => [copy.sequence.title, copy.sequence.instructions] },
  { id: "jump", icon: "hop", color: "#d9ee8c", has: puzzle => Object.keys(puzzle.jumps ?? {}).length || puzzle.jumpTotal !== undefined, copy: copy => [copy.jumps.variable, copy.guide.jumpRule[1]] },
  ...[
    ["resonance", "parallel", "#f0a6e2"],
    ["dissonance", "opposite", "#ffabc5"],
  ].map(([relation, icon, color]) => ({
    id: relation, icon, color,
    has: puzzle => puzzle.links?.some(link => link.relation === relation),
    copy: copy => [copy.links[relation].label, copy.links[relation].description],
  })),
  { id: "collection", icon: "diamond", color: "#87dbef", has: puzzle => puzzle.collection?.cells?.length, copy: copy => copy.guide.collection },
];

export function levelMechanics(puzzle) {
  if (tutorials.includes(puzzle)) return [];

  const special = mechanicTypes.filter(type => type.has(puzzle)).map(type => {
    if (type.id === "collection") return { ...type, icon: collectionIcon(puzzle) };
    if (type.id === "unreadable" && puzzle.mode === "chronology") {
      return { ...type, copy: copy => copy.sequence.unreadable };
    }
    return type;
  });
  const fundamental = fundamentalRules.filter(rule => rule.applies(puzzle, special));
  return [...fundamental, ...special];
}
