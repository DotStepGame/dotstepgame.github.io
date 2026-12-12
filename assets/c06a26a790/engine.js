import { copyFor } from "./i18n.js";
import { dailyDate, dailyHour, firstSolveDate } from "./daily.js";
import { dailyPuzzles } from "./daily-levels.js";

const firstSteps = {
  north: { dx: 0, dy: -1 },
  south: { dx: 0, dy: 1 },
  east: { dx: 1, dy: 0 },
  west: { dx: -1, dy: 0 },
};

const oppositeDirections = { north: "south", south: "north", east: "west", west: "east" };

export function boardDimensions(puzzle) {
  return { columns: puzzle.columns ?? puzzle.size, rows: puzzle.rows ?? puzzle.size };
}

export function coordinate(index, columns) {
  return String.fromCharCode(65 + index % columns) + (1 + Math.floor(index / columns));
}

export function portalEndpoints(puzzle) {
  const endpoints = new Map();
  for (const { label, ends: [first, second] } of puzzle.portals ?? []) {
    endpoints.set(first.cell, { label, side: first.side, exit: second.cell });
    endpoints.set(second.cell, { label, side: second.side, exit: first.cell });
  }
  return endpoints;
}

export function photoMarkers(puzzle, photo) {
  const markers = new Map((puzzle.occupied?.[photo] ?? []).map(index => [index, { kind: "occupied" }]));
  for (const { label, cells } of puzzle.tracers ?? []) {
    for (const [frame, index] of cells) {
      if (frame === photo) markers.set(index, { kind: "tracer", label });
    }
  }
  return markers;
}

export function emptyDraft(puzzle) {
  const { columns, rows } = boardDimensions(puzzle);
  return puzzle.clues.map(clues => Array.from(
    { length: columns * rows },
    (_, index) => clues[index] ? [clues[index]] : [],
  ));
}

export function restoreDraft(puzzle, saved) {
  const draft = emptyDraft(puzzle);
  return draft.map((frame, photo) => frame.map((fixed, index) => {
    const cell = saved?.[photo]?.[index];
    return fixed.length || !Array.isArray(cell) ? fixed : puzzle.colors.filter(color => cell.includes(color));
  }));
}

export function inspectStructure(puzzle, draft) {
  const { columns: width, rows: height } = boardDimensions(puzzle);
  const photos = draft.map(frame => {
    const rows = new Array(height).fill(0);
    const columns = new Array(width).fill(0);
    const occurrences = new Map(puzzle.colors.map(color => [color, 0]));
    let tokens = 0;
    for (const [index, cell] of frame.entries()) {
      rows[Math.floor(index / width)] += cell.length;
      columns[index % width] += cell.length;
      tokens += cell.length;
      for (const color of cell) occurrences.set(color, occurrences.get(color) + 1);
    }
    const ready = frame.length === width * height && tokens === puzzle.colors.length
      && rows.every(count => count <= 1) && columns.every(count => count <= 1)
      && Array.from(occurrences.values()).every(count => count === 1);
    return { rows, columns, tokens, duplicates: Array.from(occurrences.values()).some(count => count > 1), ready };
  });
  return { photos, ready: photos.length === puzzle.clues.length && photos.every(photo => photo.ready) };
}

function neighbors(start, end, columns) {
  return Math.abs(start % columns - end % columns)
    + Math.abs(Math.floor(start / columns) - Math.floor(end / columns)) === 1;
}

export function isJump(start, end, columns) {
  const dx = Math.abs(start % columns - end % columns);
  const dy = Math.abs(Math.floor(start / columns) - Math.floor(end / columns));
  return (dx === 0 && dy === 2) || (dy === 0 && dx === 2);
}

export function jumpRule(puzzle, color, photo) {
  const schedule = puzzle.jumps?.[color];
  if (schedule === "all" || schedule?.includes(photo)) return "required";
  if (puzzle.jumpTotal !== undefined && !puzzle.jumps) return "possible";
  return "none";
}

export function movementKind(puzzle, color, photo, start, end, columns, portals) {
  const jump = jumpRule(puzzle, color, photo);
  if (puzzle.anchors?.[photo]?.includes(start)) {
    return start === end && jump !== "required" ? "anchor" : null;
  }
  if (jump !== "required") {
    if (portals.get(start)?.exit === end) return "portal";
    if (neighbors(start, end, columns)) return "step";
  }
  return jump !== "none" && isJump(start, end, columns) ? "jump" : null;
}

export function movementDirection(kind, start, end, columns, portals) {
  if (!kind || kind === "anchor") return null;
  if (kind === "portal") return portals.get(start).side;
  if (start % columns === end % columns) return end < start ? "north" : "south";
  return end < start ? "west" : "east";
}

export function directionsAgree(first, second, relation) {
  return Boolean(first) && second === (relation === "dissonance" ? oppositeDirections[first] : first);
}

function trackConflict(puzzle, positions, moves, copy) {
  const { columns } = boardDimensions(puzzle);
  const x = index => index % columns;
  const y = index => Math.floor(index / columns);
  for (const [color, track] of Object.entries(puzzle.tracks ?? {})) {
    const name = copy.colors[color].toLowerCase();
    const route = positions.map(frame => frame.get(color));
    if (track.passages !== undefined) {
      const count = moves.get(color).filter(kind => kind === "portal").length;
      if (count !== track.passages) {
        return {
          kind: "error",
          message: copy.result.portalCount(name, count, track.passages),
          cells: route.map((cell, photo) => [photo, cell]),
        };
      }
    }
    if (track.anchorCount !== undefined) {
      const count = moves.get(color).filter(kind => kind === "anchor").length;
      if (count !== track.anchorCount) {
        return {
          kind: "error",
          message: copy.result.anchorCount(name, count, track.anchorCount),
          cells: route.map((cell, photo) => [photo, cell]),
        };
      }
    }

    if (!track.shape && !track.first) continue;
    const from = track.from ?? 0;
    const [start, middle, end] = route.slice(from, from + 3);
    const shape = start === end ? "return" : x(start) === x(end) || y(start) === y(end) ? "straight" : "turn";
    const direction = firstSteps[track.first];
    if (direction && (x(middle) - x(start) !== direction.dx || y(middle) - y(start) !== direction.dy)) {
      return {
        kind: "error",
        message: copy.result.direction(name, copy.directions[track.first], from + 1, from + 2),
        cells: [[from, start], [from + 1, middle]],
      };
    }

    if (track.shape && (shape !== track.shape || !neighbors(start, middle, columns) || !neighbors(middle, end, columns))) {
      return {
        kind: "error",
        message: copy.result.shape(name, copy.shapes[track.shape].label, from + 1, from + 3),
        cells: [[from, start], [from + 1, middle], [from + 2, end]],
      };
    }
  }
}

export function verify(puzzle, draft, language = "fr") {
  if (!inspectStructure(puzzle, draft).ready) return { kind: "incomplete" };

  const copy = copyFor(language);
  const { columns } = boardDimensions(puzzle);
  for (const cell of puzzle.fragile ?? []) {
    const occupied = draft.flatMap((frame, photo) => frame[cell].length ? [photo] : []);
    if (occupied.length > 1) {
      const [first, repeated] = occupied;
      return {
        kind: "error",
        message: copy.result.fragile(coordinate(cell, columns), first + 1, repeated + 1),
        cells: [[first, cell], [repeated, cell]],
      };
    }
  }

  const positions = draft.map(frame => new Map(
    frame.flatMap((cell, index) => cell.length ? [[cell[0], index]] : []),
  ));
  const portals = portalEndpoints(puzzle);
  const moves = new Map(puzzle.colors.map(color => [color, []]));
  let jumps = 0;

  for (let photo = 1; photo < positions.length; photo++) {
    const before = positions[photo - 1];
    const after = positions[photo];
    const burned = puzzle.burns?.[photo - 1]?.find(cell => draft[photo][cell].length);
    if (burned !== undefined) {
      return {
        kind: "error",
        message: copy.result.fire(coordinate(burned, columns), photo, photo + 1),
        cells: [[photo - 1, burned], [photo, burned]],
      };
    }
    for (const color of puzzle.colors) {
      const start = before.get(color);
      const end = after.get(color);
      const kind = movementKind(puzzle, color, photo - 1, start, end, columns, portals);
      if (kind) {
        moves.get(color).push(kind);
        if (kind === "jump") jumps++;
        continue;
      }
      const name = copy.colors[color].toLowerCase();
      if (puzzle.anchors?.[photo - 1]?.includes(start) && start !== end) {
        return {
          kind: "error",
          message: copy.result.anchor(name, coordinate(start, columns), photo + 1),
          cells: [[photo - 1, start], [photo, start], [photo, end]],
        };
      }
      const jump = jumpRule(puzzle, color, photo - 1);
      const message = jump === "none"
        ? copy.result.move(name, portals.size, photo, photo + 1)
        : copy.result.jump(name, jump, photo, photo + 1, portals.has(start));
      return { kind: "error", message, cells: [[photo - 1, start], [photo, end]] };
    }

    for (const { colors: linkedColors, relation } of puzzle.links ?? []) {
      const [first, second] = linkedColors;
      const [firstDirection, secondDirection] = linkedColors.map(color =>
        movementDirection(moves.get(color).at(-1), before.get(color), after.get(color), columns, portals),
      );
      if (!directionsAgree(firstDirection, secondDirection, relation)) {
        return {
          kind: "error",
          message: copy.result.link(copy.colors[first], copy.colors[second], relation, photo, photo + 1),
          cells: linkedColors.flatMap(color => [[photo - 1, before.get(color)], [photo, after.get(color)]]),
        };
      }
    }
  }

  if (puzzle.jumpTotal !== undefined && jumps !== puzzle.jumpTotal) {
    return { kind: "error", message: copy.result.jumpTotal(jumps, puzzle.jumpTotal) };
  }

  for (const [photo, required] of (puzzle.occupied ?? []).entries()) {
    const empty = required.find(index => !draft[photo][index].length);
    if (empty !== undefined) {
      return {
        kind: "error",
        message: copy.result.occupied(coordinate(empty, columns), photo + 1),
        cells: [[photo, empty]],
      };
    }
  }

  for (const { label, cells } of puzzle.tracers ?? []) {
    const [firstPhoto, firstIndex] = cells[0];
    const color = draft[firstPhoto][firstIndex][0];
    if (!color || cells.some(([photo, index]) => draft[photo][index][0] !== color)) {
      return { kind: "error", message: copy.result.tracer(label), cells };
    }
  }

  const uncollected = puzzle.collection?.cells?.find(cell => draft.every(frame => !frame[cell]?.length));
  if (uncollected !== undefined) {
    return {
      kind: "error",
      message: copy.result.collection(coordinate(uncollected, columns)),
      cells: draft.map((_, photo) => [photo, uncollected]),
    };
  }

  return trackConflict(puzzle, positions, moves, copy)
    ?? { kind: "success", message: copy.result.success };
}

export function initialPhotoOrder(puzzle) {
  return puzzle.clues.map((_, photo) => photo);
}

function isPhotoOrder(puzzle, order) {
  return Array.isArray(order) && order.length === puzzle.clues.length
    && new Set(order).size === order.length
    && order.every(photo => Number.isInteger(photo) && photo >= 0 && photo < order.length);
}

export function verifyOrder(puzzle, order, language = "fr") {
  if (!isPhotoOrder(puzzle, order)) return { kind: "incomplete" };
  if (puzzle.startPhoto !== undefined && order[0] !== puzzle.startPhoto) {
    return { kind: "error", message: copyFor(language).sequence.startError };
  }
  const arranged = { ...puzzle, clues: order.map(photo => puzzle.clues[photo]) };
  for (const key of ["anchors", "burns", "occupied"]) {
    if (puzzle[key]) arranged[key] = order.map(photo => puzzle[key][photo] ?? []);
  }
  if (puzzle.tracers) {
    arranged.tracers = puzzle.tracers.map(({ label, cells }) => ({
      label, cells: cells.map(([photo, cell]) => [order.indexOf(photo), cell]),
    }));
  }
  const result = verify(arranged, emptyDraft(arranged), language);
  if (puzzle.missingPhoto !== undefined && result.kind === "error") {
    return { kind: "error", message: copyFor(language).sequence.unreadableOrderError };
  }
  return result;
}

function readRecord(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}

export const progressResetKey = "dotstep:progress-reset:v1";
export const progressFeatNames = [
  "restarted", "resumed", "bruteForce", "gridOfCrosses", "meticulous", "undoStreak", "checkpointRestored", "replayed",
  "dailyEarly", "dailyMorning", "dailyNight",
];

export function progressFeats(previous, earned) {
  return Object.fromEntries(progressFeatNames.map(name => [name, previous?.[name] === true || earned?.[name] === true]));
}

function restoreCrosses(draft, saved) {
  return draft.map((frame, photo) => {
    const marks = saved?.[photo];
    if (!Array.isArray(marks)) return [];
    return [...new Set(marks.filter(index => Number.isInteger(index) && frame[index]?.length === 0))];
  });
}

export function progressGeneration() {
  try {
    return localStorage.getItem(progressResetKey) ?? "";
  } catch {
    return "";
  }
}

export function levelStorageKey(puzzle, generation) {
  const base = `dotstep:${puzzle.id}:v1`;
  return generation ? `${base}:${generation}` : base;
}

export function achievementStorageKey(generation = progressGeneration()) {
  return generation ? `dotstep:achievements:v1:${generation}` : "dotstep:achievements:v1";
}

export const preferenceStorageKey = generation => `dotstep:preferences:v1:${generation}`;
export const dailyStorageKey = generation => `dotstep:daily:v1${generation ? `:${generation}` : ""}`;
export const importUndoKey = generation => `dotstep:import-undo:v1:${generation}`;

export function readDailyHistory(generation = progressGeneration()) {
  const history = { ...readRecord(dailyStorageKey(generation))?.history };
  for (const puzzle of dailyPuzzles) {
    const saved = readRecord(levelStorageKey(puzzle, generation));
    if (saved) history[puzzle.dailyDate] = saved;
  }
  return history;
}

function readLevel(puzzle, generation) {
  return readRecord(levelStorageKey(puzzle, generation))
    ?? (puzzle.dailyDate ? readRecord(dailyStorageKey(generation))?.history?.[puzzle.dailyDate] : null);
}

export function newProgressGeneration() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

export function importPredecessor(generation = progressGeneration()) {
  const record = readRecord(importUndoKey(generation));
  return typeof record?.generation === "string" && record.generation !== generation
    && /^[a-z0-9-]*$/.test(record.generation) ? record : null;
}

export function discardGeneration(puzzles, generation) {
  if (generation === progressGeneration()) return;
  const keys = [achievementStorageKey(generation), preferenceStorageKey(generation), dailyStorageKey(generation), importUndoKey(generation)];
  for (const puzzle of [...puzzles, ...dailyPuzzles]) {
    keys.push(levelStorageKey(puzzle, generation));
    if (!generation && !puzzle.dailyDate) keys.push(`say-freeze:${puzzle.id}:v1`);
  }
  for (const key of keys) {
    try { localStorage.removeItem(key); } catch {}
  }
}

export function resetProgress(puzzles) {
  const generation = progressGeneration();
  const next = newProgressGeneration();
  const beforeImport = importPredecessor(generation);
  try {
    const preferences = localStorage.getItem(preferenceStorageKey(generation));
    if (preferences !== null) localStorage.setItem(preferenceStorageKey(next), preferences);
    if (progressGeneration() !== generation) throw new Error("Progress generation changed");
    localStorage.setItem(progressResetKey, next);
  } catch {
    discardGeneration(puzzles, next);
    return false;
  }
  discardGeneration(puzzles, generation);
  if (beforeImport) discardGeneration(puzzles, beforeImport.generation);
  return true;
}

function restoreLegacy(puzzle) {
  const previous = readRecord(`say-freeze:${puzzle.id}:v1`);
  if (!previous) return { draft: emptyDraft(puzzle), completed: false };

  const { columns, rows } = boardDimensions(puzzle);
  const draft = puzzle.clues.map((_, photo) => Array.from({ length: columns * rows }, (_, index) => {
    const placed = previous.draft?.photos?.[photo]?.[index];
    return placed ? [placed] : previous.draft?.notes?.[photo]?.[index];
  }));
  const proof = Array.isArray(previous.proof) && previous.proof.map(frame =>
    Array.isArray(frame) ? frame.map(cell => cell ? [cell] : []) : [],
  );
  const solution = proof && restoreDraft(puzzle, proof);
  const completed = Boolean(solution && verify(puzzle, solution).kind === "success");
  return { draft: restoreDraft(puzzle, draft), completed, solution: completed ? solution : null };
}

export function loadProgress(puzzle, generation = progressGeneration()) {
  const saved = readLevel(puzzle, generation);
  const progress = saved
    ? { draft: restoreDraft(puzzle, saved.draft), completed: saved.completed === true, solution: saved.solution }
    : generation || puzzle.dailyDate ? { draft: emptyDraft(puzzle), completed: false } : restoreLegacy(puzzle);
  const crosses = restoreCrosses(progress.draft, saved?.crosses);
  const checkpointDraft = Array.isArray(saved?.checkpoint?.draft) ? restoreDraft(puzzle, saved.checkpoint.draft) : null;
  const checkpoint = checkpointDraft ? { draft: checkpointDraft, crosses: restoreCrosses(checkpointDraft, saved.checkpoint.crosses) } : null;
  const order = isPhotoOrder(puzzle, saved?.order) ? saved.order : initialPhotoOrder(puzzle);
  const solutionOrder = isPhotoOrder(puzzle, saved?.solutionOrder) ? saved.solutionOrder : null;
  const restarted = saved?.restarted === true;
  const feats = progressFeats(saved?.feats);
  const firstSolvedOn = puzzle.dailyDate ? firstSolveDate(puzzle.dailyDate, saved) : null;
  return { ...progress, crosses, order, solutionOrder, restarted, feats, checkpoint, generation, firstSolvedOn };
}

export function hasDraftProgress(puzzle, { draft, crosses, order }) {
  return draft.some((frame, photo) => frame.some((cell, index) => cell.length && !puzzle.clues[photo][index]))
    || crosses.some(frame => frame.length)
    || order.some((photo, index) => photo !== index);
}

export function hasOngoingDraft(puzzle, progress) {
  if (!hasDraftProgress(puzzle, progress)) return false;
  if (!progress.completed) return true;
  return (puzzle.mode === "chronology" ? verifyOrder(puzzle, progress.order) : verify(puzzle, progress.draft)).kind !== "success";
}

export function saveProgress(puzzle, { draft, crosses, order, completed, solution, solutionOrder, restarted, feats, checkpoint, generation, verified }) {
  if (progressGeneration() !== generation) return false;
  try {
    const key = levelStorageKey(puzzle, generation);
    const previous = readLevel(puzzle, generation);
    // Keep the first completion beside its draft so replay and edits cannot move the date.
    const now = Date.now();
    const today = puzzle.dailyDate ? dailyDate(now) : null;
    if (today && puzzle.dailyDate > today) return false;
    const firstSolvedOn = today && (previous?.completed
      ? firstSolveDate(puzzle.dailyDate, previous)
      : completed && today);
    const earned = progressFeats(previous?.feats, feats);
    if (today && completed && verified) {
      const hour = dailyHour(now);
      // Older records marked any solve before 8 without recording the hour.
      earned.dailyMorning ||= hour >= 5 && hour < 8;
      earned.dailyNight ||= hour >= 23 || hour < 4;
    }
    localStorage.setItem(key, JSON.stringify({
      draft,
      crosses,
      order,
      completed: completed || previous?.completed === true,
      solution: solution ?? previous?.solution,
      solutionOrder: solutionOrder ?? previous?.solutionOrder,
      checkpoint: checkpoint ?? previous?.checkpoint,
      restarted: restarted === true,
      feats: earned,
      ...(firstSolvedOn ? { firstSolvedOn } : {}),
    }));
    return true;
  } catch {
    return false;
  }
}
