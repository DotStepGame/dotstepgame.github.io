import { copyFor } from "./i18n.js";

const firstSteps = {
  north: { dx: 0, dy: -1 },
  south: { dx: 0, dy: 1 },
  east: { dx: 1, dy: 0 },
  west: { dx: -1, dy: 0 },
};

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

function trackConflict(puzzle, positions, portals, copy) {
  const { columns } = boardDimensions(puzzle);
  const x = index => index % columns;
  const y = index => Math.floor(index / columns);
  for (const [color, track] of Object.entries(puzzle.tracks ?? {})) {
    const name = copy.colors[color].toLowerCase();
    const route = positions.map(frame => frame.get(color));
    if (track.passages !== undefined) {
      const count = route.slice(1).filter((cell, index) => portals.get(route[index])?.exit === cell).length;
      if (count !== track.passages) {
        return {
          kind: "error",
          message: copy.result.portalCount(name, count, track.passages),
          cells: route.map((cell, photo) => [photo, cell]),
        };
      }
    }
    if (track.anchorCount !== undefined) {
      const count = route.slice(0, -1).filter((cell, photo) =>
        cell === route[photo + 1] && puzzle.anchors?.[photo]?.includes(cell),
      ).length;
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

  for (let photo = 1; photo < positions.length; photo++) {
    const burned = puzzle.burns?.[photo - 1]?.find(cell => draft[photo][cell].length);
    if (burned !== undefined) {
      return {
        kind: "error",
        message: copy.result.fire(coordinate(burned, columns), photo, photo + 1),
        cells: [[photo - 1, burned], [photo, burned]],
      };
    }
    for (const color of puzzle.colors) {
      const start = positions[photo - 1].get(color);
      const end = positions[photo].get(color);
      if (puzzle.anchors?.[photo - 1]?.includes(start)) {
        if (start === end) continue;
        return {
          kind: "error",
          message: copy.result.anchor(copy.colors[color].toLowerCase(), coordinate(start, columns), photo + 1),
          cells: [[photo - 1, start], [photo, start], [photo, end]],
        };
      }
      if (portals.get(start)?.exit !== end && !neighbors(start, end, columns)) {
        return {
          kind: "error",
          message: copy.result.move(copy.colors[color].toLowerCase(), portals.size, photo, photo + 1),
          cells: [[photo - 1, start], [photo, end]],
        };
      }
    }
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

  return trackConflict(puzzle, positions, portals, copy)
    ?? { kind: "success", message: copy.result.success };
}

function readRecord(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}

function storageKey(puzzle) {
  return `dotstep:${puzzle.id}:v1`;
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
  return {
    draft: restoreDraft(puzzle, draft),
    completed: Boolean(proof && verify(puzzle, restoreDraft(puzzle, proof)).kind === "success"),
  };
}

export function loadProgress(puzzle) {
  const saved = readRecord(storageKey(puzzle));
  return saved && typeof saved === "object"
    ? { draft: restoreDraft(puzzle, saved.draft), completed: saved.completed === true }
    : restoreLegacy(puzzle);
}

export function saveProgress(puzzle, draft, completed) {
  try {
    const previous = readRecord(storageKey(puzzle));
    localStorage.setItem(storageKey(puzzle), JSON.stringify({
      draft,
      completed: completed || previous?.completed === true,
    }));
    return true;
  } catch {
    return false;
  }
}
