import { directionsAgree, emptyDraft, isJump, movementDirection, movementKind, portalEndpoints, verify } from "./engine.js";

const directions = { north: [0,-1], south: [0,1], east: [1,0], west: [-1,0] };
const range = length => Array.from({ length }, (_, i) => i);

function visitsSquare(path, [photo, cell]) {
  return photo === null ? path.cells.includes(cell) : path.cells[photo] === cell;
}

export function findRoutes(puzzle, limit = 1) {
  const { size, clues, colors, occupied, tracers = [], tracks = {}, links = [] } = puzzle;
  const width = puzzle.columns ?? size;
  const height = puzzle.rows ?? size;
  const fragile = new Set(puzzle.fragile ?? []);
  const cells = range(width * height);
  const x = cell => cell % width;
  const y = cell => Math.floor(cell / width);
  const separate = (a, b) => x(a) !== x(b) && y(a) !== y(b);
  const adjacent = (a, b) => Math.abs(x(a)-x(b)) + Math.abs(y(a)-y(b)) === 1;
  const exits = portalEndpoints(puzzle);
  const relations = new Map(colors.map(color => [color, new Map()]));
  for (const { colors: [first, second], relation } of links) {
    relations.get(first).set(second, relation);
    relations.get(second).set(first, relation);
  }
  const hasJumps = Boolean(puzzle.jumps) || puzzle.jumpTotal !== undefined;
  const neighbors = cells.map(a => cells.filter(b =>
    a === b || adjacent(a,b) || exits.get(a)?.exit === b || (hasJumps && isJump(a,b,width)),
  ));
  const required = clues.map((clue, photo) => [...new Set([
    ...Object.keys(clue).map(Number),
    ...(occupied?.[photo] ?? []),
    ...tracers.flatMap(({ cells }) => cells.filter(([f]) => f === photo).map(([,cell]) => cell)),
  ])]);
  const domains = colors.map(color => {
    const allowed = clues.map((clue, photo) => {
      const fixed = Object.keys(clue).find(index => clue[index] === color);
      return new Set(cells.filter(cell =>
        (fixed === undefined || cell === Number(fixed)) && (!clue[cell] || clue[cell] === color)
        && !puzzle.burns?.[photo - 1]?.includes(cell)
        && required[photo].every(known => cell === known || separate(cell,known)),
      ));
    });
    const track = tracks[color] ?? {};
    const linked = relations.get(color).size > 0;
    function paths(prefix, portals, anchors, jumps, headings) {
      if (portals > (track.passages ?? Infinity) || anchors > (track.anchorCount ?? Infinity)
        || jumps > (puzzle.jumpTotal ?? Infinity)) return [];
      const photo = prefix.length;
      if (photo === clues.length) {
        if (track.passages !== undefined && portals !== track.passages) return [];
        if (track.anchorCount !== undefined && anchors !== track.anchorCount) return [];
        if (track.shape || track.first) {
          const [a,b,c] = prefix.slice(track.from ?? 0);
          const shape = a === c ? "return" : x(a) === x(c) || y(a) === y(c) ? "straight" : "turn";
          if (track.shape && (track.shape !== shape || !adjacent(a,b) || !adjacent(b,c))) return [];
          if (track.first) {
            const [dx,dy] = directions[track.first];
            if (x(b)-x(a) !== dx || y(b)-y(a) !== dy) return [];
          }
        }
        if (tracers.some(({ cells }) => cells.some(([f,i]) => (prefix[f] === i) !== (prefix[cells[0][0]] === cells[0][1])))) return [];
        return [{ cells: prefix, jumps, headings }];
      }
      const last = prefix.at(-1);
      const options = photo === 0 ? allowed[photo] : neighbors[last];
      return [...options].flatMap(cell => {
        if (!allowed[photo].has(cell) || (fragile.has(cell) && prefix.includes(cell))) return [];
        const kind = photo === 0 ? "start" : movementKind(puzzle, color, photo - 1, last, cell, width, exits);
        if (!kind) return [];
        const heading = linked && photo > 0 ? movementDirection(kind, last, cell, width, exits) : null;
        if (linked && photo > 0 && !heading) return [];
        return paths([...prefix, cell], portals + Number(kind === "portal"), anchors + Number(kind === "anchor"),
          jumps + Number(kind === "jump"), heading ? [...headings, heading] : headings);
      });
    }
    return { color, paths: paths([], 0, 0, 0, []) };
  });
  const solutions = [];
  function search(remaining, chosen, pending, jumps) {
    if (remaining.length === 0) {
      if (!pending.length && (puzzle.jumpTotal === undefined || jumps === puzzle.jumpTotal)) {
        solutions.push(Object.fromEntries(chosen));
      }
      return;
    }
    if (puzzle.jumpTotal !== undefined) {
      let minimum = jumps;
      let maximum = jumps;
      for (const { paths } of remaining) {
        minimum += Math.min(...paths.map(path => path.jumps));
        maximum += Math.max(...paths.map(path => path.jumps));
      }
      if (puzzle.jumpTotal < minimum || puzzle.jumpTotal > maximum) return;
    }
    const best = remaining.reduce((a,b) => a.paths.length <= b.paths.length ? a : b);
    let moves = best.paths.map(path => [best.color, path]);
    for (const target of pending) {
      if (target[0] === null) {
        // Different tokens can visit a collectible in the same solution.
        if (!remaining.some(({ paths }) => paths.some(path => visitsSquare(path, target)))) return;
        continue;
      }
      const covered = [];
      for (const domain of remaining) {
        for (const path of domain.paths) {
          if (visitsSquare(path, target)) covered.push([domain.color, path]);
          if (covered.length >= moves.length) break;
        }
        if (covered.length >= moves.length) break;
      }
      if (covered.length === 0) return;
      if (covered.length < moves.length) moves = covered;
    }
    for (const [selected, path] of moves) {
      if (solutions.length >= limit) return;
      const candidates = remaining.filter(domain => domain.color !== selected).map(({ color, paths }) => {
        const relation = relations.get(selected).get(color);
        return {
          color,
          paths: paths.filter(candidate =>
            (!relation || path.headings.every((direction, photo) => directionsAgree(direction, candidate.headings[photo], relation)))
            && candidate.cells.every((cell, photo) =>
              separate(cell, path.cells[photo]) && (!fragile.has(cell) || !path.cells.includes(cell)),
            ),
          ),
        };
      });
      if (candidates.some(({ paths }) => paths.length === 0)) continue;
      search(candidates, [...chosen, [selected, path.cells]],
        pending.filter(target => !visitsSquare(path, target)), jumps + path.jumps);
    }
  }
  const targets = required.flatMap((cells, photo) => cells.map(cell => [photo, cell]));
  for (const cell of puzzle.collection?.cells ?? []) targets.push([null, cell]);
  search(domains, [], targets, 0);
  return solutions;
}

export function findSolution(puzzle, language) {
  const [routes] = findRoutes(puzzle);
  if (!routes) return null;
  const draft = emptyDraft(puzzle);
  for (const [color, path] of Object.entries(routes)) {
    path.forEach((cell, photo) => { draft[photo][cell] = [color]; });
  }
  return verify(puzzle, draft, language).kind === "success" ? draft : null;
}
