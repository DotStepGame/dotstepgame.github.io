import { puzzles, puzzlePath, tutorials, worlds } from "./campaign.js";
import {
  boardDimensions, coordinate, emptyDraft, initialPhotoOrder, inspectStructure, loadProgress, photoMarkers,
  portalEndpoints, progressGeneration, progressResetKey, resetProgress, restoreDraft, saveProgress, verify, verifyOrder,
} from "./engine.js";
import { copyFor } from "./i18n.js";

const language = document.documentElement.lang;
const copy = copyFor(language);
const colors = copy.colors;

function bindDialog(id) {
  const dialog = document.getElementById(`${id}-dialog`);
  const opener = document.getElementById(`open-${id}`);
  opener.addEventListener("click", () => dialog.showModal());
  dialog.addEventListener("click", event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener("close", () => opener.focus({ preventScroll: true }));
  return dialog;
}

const rules = bindDialog("rules");
const settings = bindDialog("settings");
const settingKey = name => `dotstep:${name}-preference:v1`;

function getSetting(name) {
  try {
    return localStorage.getItem(settingKey(name));
  } catch {
    return null;
  }
}

function storeSetting(name, value) {
  try {
    localStorage.setItem(settingKey(name), value);
  } catch {
    // Keep the current view usable when storage is unavailable.
  }
}

function bindSetting(name, property) {
  const { dataset } = document.documentElement;
  const defaultValue = dataset[property];
  const choices = [...settings.querySelectorAll(`input[name="${name}"]`)];
  const isCheckbox = choices[0].type === "checkbox";
  const values = isCheckbox ? ["true", "false"] : choices.map(choice => choice.value);

  function apply(value) {
    const selected = values.includes(value) ? value : defaultValue;
    dataset[property] = selected;
    for (const choice of choices) choice.checked = isCheckbox ? selected === "true" : choice.value === selected;
  }

  function sync() {
    apply(getSetting(name) ?? dataset[property]);
  }

  sync();
  for (const choice of choices) {
    choice.addEventListener("change", () => {
      const value = isCheckbox ? String(choice.checked) : choice.value;
      storeSetting(name, value);
      apply(value);
    });
  }
  window.addEventListener("pageshow", sync);
  window.addEventListener("storage", event => {
    if (event.key === settingKey(name)) apply(event.newValue);
  });
}

bindSetting("hand", "hand");
bindSetting("clue-style", "clueStyle");
bindSetting("colored-ribbon", "coloredRibbon");
bindSetting("clear-color-shortcut", "clearColorShortcut");

for (const link of settings.querySelectorAll("[data-language]")) {
  link.addEventListener("click", event => {
    storeSetting("language", link.dataset.language);
    if (link.dataset.language === language) event.preventDefault();
    else {
      link.search = location.search;
      link.hash = location.hash;
    }
  });
}

function bindProgressReset(onReset) {
  const button = settings.querySelector("[data-reset-progress]");
  const status = settings.querySelector("[data-reset-progress-status]");
  let timer;
  let pointer;
  let key;
  function cancel() {
    clearTimeout(timer);
    timer = undefined;
    pointer = undefined;
    key = undefined;
    button.removeAttribute("data-holding");
  }
  function hold() {
    status.hidden = true;
    button.setAttribute("data-holding", "");
    timer = setTimeout(() => {
      cancel();
      const cleared = resetProgress(puzzles);
      status.textContent = cleared ? copy.progress.done : copy.noStorage;
      status.hidden = false;
      if (cleared) onReset();
    }, 3000);
  }
  button.addEventListener("pointerdown", event => {
    if (timer !== undefined || event.button !== 0 || !event.isPrimary) return;
    pointer = event.pointerId;
    button.setPointerCapture(pointer);
    hold();
  });
  button.addEventListener("pointermove", event => {
    if (event.pointerId !== pointer) return;
    const area = button.getBoundingClientRect();
    if (event.clientX < area.left || event.clientX > area.right || event.clientY < area.top || event.clientY > area.bottom) cancel();
  });
  for (const name of ["pointerup", "pointercancel", "lostpointercapture"]) {
    button.addEventListener(name, event => {
      if (event.pointerId === pointer) cancel();
    });
  }
  button.addEventListener("contextmenu", event => event.preventDefault());
  button.addEventListener("keydown", event => {
    if (event.key !== " " && event.key !== "Enter") return;
    event.preventDefault();
    if (timer !== undefined || event.repeat) return;
    key = event.key;
    hold();
  });
  button.addEventListener("keyup", event => {
    if (event.key === key) cancel();
  });
  button.addEventListener("blur", cancel);
  settings.addEventListener("close", cancel);
  window.addEventListener("blur", cancel);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) cancel();
  });
}

let worldFilter = "all";

function startHome(home) {
  const progress = new Map(puzzles.map(puzzle => [puzzle.id, loadProgress(puzzle)]));
  for (const link of home.querySelectorAll("[data-level-link]")) {
    const saved = progress.get(link.dataset.levelLink);
    const puzzle = puzzles.find(entry => entry.id === link.dataset.levelLink);
    const placed = saved.draft.some((frame, photo) =>
      frame.some((cell, index) => cell.length && !puzzle.clues[photo][index]),
    );
    const card = link.closest(".level-card");
    const started = placed || saved.crosses.some(frame => frame.length) || saved.order.some((photo, index) => photo !== index);
    const action = saved.completed ? copy.replay : started ? copy.resume : copy.play;
    const title = card.querySelector(".level-caption strong").textContent;
    card.toggleAttribute("data-completed", saved.completed);
    card.querySelector(".level-check").hidden = !saved.completed;
    link.textContent = action;
    link.setAttribute("aria-label", `${action} · ${title}`);
    link.href = `./${puzzlePath(puzzle)}${saved.completed ? "?rejouer" : ""}`;
  }

  const solvedLessons = tutorials.filter(puzzle => progress.get(puzzle.id).completed).length;
  home.querySelector("[data-lesson-progress]").textContent = `${solvedLessons}/${tutorials.length} ${copy.solved}`;
  let visibleLevels = 0;
  let visibleWorlds = 0;
  let solvedLevels = 0;
  let completedWorlds = 0;
  for (const world of worlds) {
    const panel = home.querySelector(`#${world.id}`);
    const total = world.levels.length;
    const solved = world.levels.filter(puzzle => progress.get(puzzle.id).completed).length;
    const completed = solved === total;
    const counter = panel.querySelector("[data-world-count]");
    counter.textContent = `${solved}/${total}`;
    counter.toggleAttribute("data-complete", completed);

    const visible = worldFilter === "all" || worldFilter === (world.mode ?? "classic");
    panel.hidden = !visible;
    if (!visible) continue;
    visibleLevels += total;
    visibleWorlds++;
    solvedLevels += solved;
    completedWorlds += Number(completed);
  }
  home.querySelector("[data-level-progress]").textContent = `${solvedLevels}/${visibleLevels}`;
  home.querySelector("[data-world-progress]").textContent = `${completedWorlds}/${visibleWorlds}`;
  for (const filter of home.querySelectorAll("[data-world-filter]")) {
    filter.setAttribute("aria-pressed", String(filter.dataset.worldFilter === worldFilter));
  }

  const start = home.querySelector("[data-start]");
  const nextLesson = tutorials.find(puzzle => !progress.get(puzzle.id).completed);
  start.parentElement.hidden = !nextLesson;
  if (nextLesson) {
    start.href = `./${puzzlePath(nextLesson)}`;
    start.textContent = solvedLessons ? copy.resumeTutorial : copy.start;
  }

  try {
    localStorage.setItem("dotstep:storage-test", "1");
    localStorage.removeItem("dotstep:storage-test");
  } catch {
    home.querySelector("[data-storage-note]").textContent = copy.noStorage;
  }
}

function make(tag, className, value) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (value) node.textContent = value;
  return node;
}

function token(color) {
  const mark = make("span", "token");
  mark.dataset.color = color;
  mark.setAttribute("aria-hidden", "true");
  mark.append(make("i"));
  return mark;
}

function renderBoard(puzzle, photo, editCell) {
  const { columns: width, rows: height } = boardDimensions(puzzle);
  const chronology = puzzle.mode === "chronology";
  const letter = String.fromCharCode(65 + photo);
  const photoName = chronology ? copy.sequence.shot(letter) : `${copy.photo} ${photo + 1}`;
  const title = make("h2", "", photoName);
  const missing = puzzle.missingPhoto === photo;
  if (missing) title.append(" ", make("span", "shot-tag", copy.illegible));
  if (chronology && puzzle.startPhoto === photo) title.append(" ", make("span", "shot-tag shot-start", copy.sequence.start));
  const counter = make("span", "shot-count");
  const header = make("header", "shot-heading");
  header.append(title, counter);

  const board = make("div", "board");
  board.toggleAttribute("data-portals", Boolean(puzzle.portals?.length));
  const rows = [];
  const columns = [];
  const cells = [];
  const markers = photoMarkers(puzzle, photo);
  const anchors = new Set(puzzle.anchors?.[photo] ?? []);
  const fire = new Set(puzzle.burns?.[photo] ?? []);
  const fragile = new Set(puzzle.fragile ?? []);
  board.append(make("span", "axis", ""));
  for (let column = 0; column < width; column++) {
    const axis = make("span", "axis", String.fromCharCode(65 + column));
    axis.dataset.axis = "column";
    columns.push(axis);
    board.append(axis);
  }
  for (let row = 0; row < height; row++) {
    const axis = make("span", "axis", row + 1);
    axis.dataset.axis = "row";
    rows.push(axis);
    board.append(axis);
    for (let column = 0; column < width; column++) {
      const index = row * width + column;
      const button = make("button", "cell");
      button.type = "button";
      const given = Boolean(puzzle.clues[photo][index]);
      button.disabled = !editCell || given;
      button.toggleAttribute("data-given", given && !chronology);
      button.tabIndex = -1;
      button.dataset.index = index;
      const marker = markers.get(index);
      if (marker) button.dataset.marker = marker.kind;
      button.toggleAttribute("data-anchor", anchors.has(index));
      button.toggleAttribute("data-fire", fire.has(index));
      button.toggleAttribute("data-fragile", fragile.has(index));
      if (editCell) button.addEventListener("click", () => editCell(photo, index));
      cells.push(button);
      board.append(button);
    }
  }

  const firstEditable = cells.find(button => !button.disabled);
  if (firstEditable) firstEditable.tabIndex = 0;
  board.addEventListener("focusin", ({ target }) => {
    if (!target.matches(".cell:enabled")) return;
    if (firstEditable) for (const button of cells) button.tabIndex = button === target ? 0 : -1;
  });
  const direction = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
  board.addEventListener("keydown", event => {
    const movement = direction[event.key];
    if (!movement || !event.target.matches(".cell")) return;
    event.preventDefault();
    const [dx, dy] = movement;
    const index = Number(event.target.dataset.index);
    let x = index % width + dx;
    let y = Math.floor(index / width) + dy;
    while (x >= 0 && x < width && y >= 0 && y < height) {
      const next = cells[y * width + x];
      if (!next.disabled) {
        next.focus();
        return;
      }
      x += dx;
      y += dy;
    }
  });

  const shot = make("article", "shot");
  shot.toggleAttribute("data-missing", missing);
  shot.append(header, board);
  return { shot, cells, counter, rows, columns, markers, anchors, fire, photoName, letter };
}

function paintBoard(puzzle, photo, view, frame, {
  crosses = [], activeTool, conflicts = [], portals = portalEndpoints(puzzle),
} = {}) {
  const { columns: width } = boardDimensions(puzzle);
  for (const [index, button] of view.cells.entries()) {
    const contents = frame[index];
    const crossed = crosses.includes(index);
    const marker = view.markers.get(index);
    const anchor = view.anchors.has(index);
    const burning = view.fire.has(index);
    const fragile = button.hasAttribute("data-fragile");
    const portal = portals.get(index);
    if (portal) {
      button.dataset.portalSide = portal.side;
      button.dataset.gate = portal.label;
    }
    const emptyDescription = crossed ? copy.crossed : marker ? copy.unknown : copy.empty;
    const description = contents.map(color => colors[color]).join(", ") || emptyDescription;
    const label = [view.photoName, coordinate(index, width), description];
    if (button.hasAttribute("data-given")) label.push(copy.fixed);
    if (marker?.kind === "tracer") label.push(`${copy.badge} ${marker.label}`);
    if (marker?.kind === "occupied") label.push(copy.occupied);
    if (anchor) label.push(copy.anchor);
    if (burning) label.push(copy.fire);
    if (fragile) label.push(copy.fragile);
    if (portal) label.push(`${copy.portal} ${portal.label}`, `${copy.exit} ${coordinate(portal.exit, width)}`);
    button.setAttribute("aria-label", label.join(", "));
    button.toggleAttribute("data-selected-color", contents.includes(activeTool));
    button.toggleAttribute("data-conflict", conflicts.some(([shot, square]) => shot === photo && square === index));
    if (crossed) {
      const cross = make("span", "cell-cross");
      cross.setAttribute("aria-hidden", "true");
      button.replaceChildren(cross);
    } else if (contents.length > 1) {
      const candidates = make("span", "candidates");
      candidates.dataset.count = contents.length;
      candidates.append(...contents.map(token));
      button.replaceChildren(candidates);
    } else {
      button.replaceChildren(...contents.map(token));
    }
    if (marker?.kind === "tracer") {
      const badge = make("span", "tracer-marker", marker.label);
      badge.dataset.badge = marker.label;
      badge.setAttribute("aria-hidden", "true");
      button.append(badge);
    }
    if (anchor) {
      const icon = make("span", "anchor-marker", "⚓︎");
      icon.setAttribute("aria-hidden", "true");
      button.append(icon);
    }
    if (burning) {
      const icon = make("span", "fire-marker", "🔥︎");
      icon.setAttribute("aria-hidden", "true");
      button.append(icon);
    }
    if (fragile) {
      const crack = make("span", "fragile-marker");
      crack.setAttribute("aria-hidden", "true");
      button.append(crack);
    }
    if (portal) {
      const gate = make("span", "portal-marker", portal.label);
      gate.dataset.gate = portal.label;
      gate.dataset.side = portal.side;
      gate.setAttribute("aria-hidden", "true");
      button.append(gate);
    }
  }
}

function showGame(game) {
  game.querySelector("[data-loading]").hidden = true;
  game.querySelector("[data-game-content]").hidden = false;
}

function savedSolution(puzzle, progress) {
  if (!progress.completed) return null;
  const drafts = progress.solution ? [restoreDraft(puzzle, progress.solution), progress.draft] : [progress.draft];
  return drafts.find(draft => verify(puzzle, draft, language).kind === "success") ?? null;
}

function play(game, puzzle, saved, replay) {
  let { draft, crosses, completed } = saved;
  const { generation } = saved;
  let solution = savedSolution(puzzle, saved);
  if (replay) {
    draft = emptyDraft(puzzle);
    crosses = puzzle.clues.map(() => []);
  }
  let activeTool = puzzle.colors[0];
  const savedResult = completed ? verify(puzzle, draft, language) : null;
  let report = savedResult?.kind === "success" ? savedResult : null;
  const history = [];
  const palette = game.querySelector("[data-palette]");
  const undoButton = game.querySelector("[data-undo]");
  const verifyButton = game.querySelector("[data-verify]");
  const nextLink = game.querySelector("[data-next]");
  const readiness = game.querySelector("[data-readiness]");
  const feedback = game.querySelector("[data-feedback]");
  const storageNote = game.querySelector("[data-storage-note]");
  const portals = portalEndpoints(puzzle);

  const views = puzzle.clues.map((_, photo) => renderBoard(puzzle, photo, editCell));
  game.querySelector("[data-shots]").append(...views.map(view => view.shot));

  const annotationTools = {
    erase: { label: copy.erase, title: copy.eraseTitle, key: "E", symbol: "⌫" },
    cross: { label: copy.cross, title: copy.crossTitle, key: "X", symbol: "×" },
  };
  const annotations = make("div", "annotation-tools");
  const tools = [...puzzle.colors, ...Object.keys(annotationTools)].map((tool, index) => {
    const annotation = annotationTools[tool];
    const label = annotation?.label ?? colors[tool];
    const button = make("button", "tool");
    button.type = "button";
    button.dataset.tool = tool;
    button.setAttribute("aria-label", label);
    if (annotation) button.title = annotation.title;
    const key = make("kbd", "", annotation?.key ?? index + 1);
    key.setAttribute("aria-hidden", "true");
    const caption = make("span", "tool-caption");
    caption.append(make("span", "tool-name", label));
    const icon = annotation ? make("span", "tool-icon", annotation.symbol) : token(tool);
    icon.setAttribute("aria-hidden", "true");
    button.append(icon, caption, key);
    const track = puzzle.tracks?.[tool];
    if (track) {
      const details = make("span", "tool-track");
      details.id = `trajet-${tool}`;
      if (track.shape) details.append(make("span", "tool-shape", copy.shapes[track.shape].label));
      if (track.first) details.append(make("span", "", copy.directions[track.first]));
      if (track.from !== undefined) details.append(make("span", "", copy.photosRange(track.from + 1, track.from + 3)));
      if (track.passages !== undefined) {
        details.append(make("span", "tool-shape", copy.portalCount(track.passages)));
      }
      if (track.anchorCount !== undefined) {
        details.append(make("span", "tool-shape", copy.anchorCount(track.anchorCount)));
      }
      button.append(details);
      button.dataset.track = track.shape ?? (track.passages !== undefined ? "portal" : "anchor");
      button.setAttribute("aria-describedby", details.id);
    }
    button.addEventListener("click", () => selectTool(tool));
    (annotation ? annotations : palette).append(button);
    return button;
  });
  palette.append(annotations);

  function selectTool(tool) {
    activeTool = tool;
    for (const button of tools) button.setAttribute("aria-pressed", String(button.dataset.tool === activeTool));
    for (const [photo, view] of views.entries()) {
      for (const [index, cell] of view.cells.entries()) cell.toggleAttribute("data-selected-color", draft[photo][index].includes(activeTool));
    }
  }

  function editCell(photo, index) {
    if (puzzle.clues[photo][index]) return;
    const current = draft[photo][index];
    const crossed = crosses[photo].includes(index);
    const markEmpty = activeTool === "cross" && !crossed;
    const updated = annotationTools[activeTool] ? [] : puzzle.colors.filter(color => (color === activeTool) !== current.includes(color));
    const nextDraft = current.length || updated.length ? draft.map((frame, shot) =>
      shot === photo ? frame.map((cell, square) => square === index ? updated : cell) : frame,
    ) : draft;
    const nextCrosses = crossed === markEmpty ? crosses : crosses.map((frame, shot) => {
      if (shot !== photo) return frame;
      return markEmpty ? [...frame, index] : frame.filter(square => square !== index);
    });
    change(nextDraft, nextCrosses);
  }

  function clearColor(color) {
    let removed = false;
    const nextDraft = draft.map((frame, photo) => frame.map((cell, index) => {
      if (puzzle.clues[photo][index] || !cell.includes(color)) return cell;
      removed = true;
      return cell.filter(value => value !== color);
    }));
    if (removed) change(nextDraft);
  }

  function persist() {
    storageNote.hidden = saveProgress(puzzle, { draft, crosses, completed, solution, generation });
  }

  function change(nextDraft, nextCrosses = crosses) {
    if (nextDraft === draft && nextCrosses === crosses) return;
    history.push({ draft, crosses });
    if (nextDraft !== draft) report = null;
    draft = nextDraft;
    crosses = nextCrosses;
    persist();
    update();
  }

  function undo() {
    const previous = history.pop();
    if (!previous) return;
    if (previous.draft !== draft) report = null;
    ({ draft, crosses } = previous);
    persist();
    update();
  }

  function update() {
    const structure = inspectStructure(puzzle, draft);
    for (const [photo, view] of views.entries()) {
      const stats = structure.photos[photo];
      view.counter.textContent = stats.ready ? copy.ready : `${stats.tokens}/${puzzle.colors.length} ${copy.tokenCount}`;
      view.counter.toggleAttribute("data-ready", stats.ready);
      for (const [index, axis] of view.rows.entries()) axis.toggleAttribute("data-busy", stats.rows[index] > 1);
      for (const [index, axis] of view.columns.entries()) axis.toggleAttribute("data-busy", stats.columns[index] > 1);
      paintBoard(puzzle, photo, view, draft[photo], {
        crosses: crosses[photo], activeTool, conflicts: report?.cells, portals,
      });
    }

    const solved = report?.kind === "success";
    const readyCount = structure.photos.filter(photo => photo.ready).length;
    readiness.textContent = `${readyCount}/${puzzle.clues.length} ${copy.readyCount}`;
    const problem = structure.photos.find(photo => !photo.ready);
    const guidance = problem?.duplicates ? copy.duplicates : copy.structure;
    const readyText = puzzle.tracks || puzzle.anchors || puzzle.portals || puzzle.burns || puzzle.fragile
      ? copy.readyClues
      : copy.readyMoves;
    feedback.textContent = report?.message ?? (structure.ready ? readyText : guidance);
    feedback.dataset.result = report?.kind ?? "";
    verifyButton.disabled = !structure.ready;
    verifyButton.hidden = solved;
    nextLink.hidden = !solved;
    undoButton.disabled = history.length === 0;
  }

  undoButton.addEventListener("click", undo);
  game.querySelector("[data-reset]").addEventListener("click", () => change(emptyDraft(puzzle), puzzle.clues.map(() => [])));
  verifyButton.addEventListener("click", () => {
    report = verify(puzzle, draft, language);
    if (report.kind === "success") {
      completed = true;
      solution = draft;
      persist();
    }
    update();
    if (report.kind === "success") nextLink.focus({ preventScroll: true });
  });

  const heldEraseKeys = new Set();
  document.addEventListener("keyup", event => heldEraseKeys.delete(event.code || event.key));
  window.addEventListener("blur", () => heldEraseKeys.clear());
  document.addEventListener("keydown", event => {
    if (event.defaultPrevented || rules.open || settings.open) return;
    if ((event.ctrlKey || event.metaKey) && !event.shiftKey && event.key.toLowerCase() === "z" && history.length) {
      event.preventDefault();
      undo();
      return;
    }
    if (event.ctrlKey || event.metaKey || event.altKey) return;

    const shortcutEnabled = document.documentElement.dataset.clearColorShortcut === "true";
    if (shortcutEnabled && (event.key === "Delete" || event.key === "Backspace")) {
      heldEraseKeys.add(event.code || event.key);
      event.preventDefault();
      return;
    }

    if (event.code === "KeyE") selectTool("erase");
    if (event.code === "KeyX") selectTool("cross");
    const digit = /^Digit([1-8])$/.exec(event.code)?.[1] ?? event.key;
    const color = /^[1-8]$/.test(digit) && puzzle.colors[Number(digit) - 1];
    if (!color) return;
    if (shortcutEnabled && heldEraseKeys.size) {
      event.preventDefault();
      if (!event.repeat) clearColor(color);
    } else {
      selectTool(color);
    }
  });

  selectTool(activeTool);
  update();
  if (replay) persist();
  showGame(game);
}

function playChronology(game, puzzle, saved, replay) {
  const shots = game.querySelector("[data-shots]");
  const undoButton = game.querySelector("[data-undo]");
  const verifyButton = game.querySelector("[data-verify]");
  const nextLink = game.querySelector("[data-next]");
  const feedback = game.querySelector("[data-feedback]");
  const storageNote = game.querySelector("[data-storage-note]");
  const initial = initialPhotoOrder(puzzle);
  let order = replay ? initial : saved.order;
  let { completed, solutionOrder } = saved;
  const savedResult = completed ? verifyOrder(puzzle, order, language) : null;
  let report = savedResult?.kind === "success" ? savedResult : null;
  const history = [];
  game.querySelector("[data-readiness]").hidden = true;

  const views = initial.map(photo => {
    const view = renderBoard(puzzle, photo);
    const actions = make("div", "shot-actions");
    const buttons = [-1, 1].map((offset, index) => {
      const direction = index ? copy.sequence.later : copy.sequence.earlier;
      const button = make("button", "shot-move", direction);
      button.type = "button";
      button.setAttribute("aria-label", copy.sequence.move(view.letter, direction.toLowerCase()));
      button.addEventListener("click", () => {
        const from = order.indexOf(photo);
        const to = from + offset;
        if (to < 0 || to >= order.length) return;
        const next = [...order];
        [next[from], next[to]] = [next[to], next[from]];
        change(next);
        (button.disabled ? buttons[1 - index] : button).focus({ preventScroll: true });
      });
      actions.append(button);
      return button;
    });
    view.shot.append(actions);
    return { ...view, buttons };
  });

  function persist() {
    storageNote.hidden = saveProgress(puzzle, { ...saved, order, completed, solutionOrder });
  }

  function update() {
    const conflicts = (report?.cells ?? []).map(([position, cell]) => [order[position], cell]);
    for (const [position, photo] of order.entries()) {
      const view = views[photo];
      view.counter.textContent = copy.sequence.position(position + 1, order.length);
      view.buttons[0].disabled = position === 0;
      view.buttons[1].disabled = position === order.length - 1;
      paintBoard(puzzle, photo, view, saved.draft[photo], { conflicts });
    }
    shots.append(...order.map(photo => views[photo].shot));
    const solved = report?.kind === "success";
    feedback.textContent = solved ? copy.sequence.success : report?.message ?? "";
    feedback.dataset.result = report?.kind ?? "";
    verifyButton.disabled = false;
    verifyButton.hidden = solved;
    nextLink.hidden = !solved;
    undoButton.disabled = history.length === 0;
  }

  function change(next) {
    if (next.every((photo, index) => photo === order[index])) return;
    history.push(order);
    order = next;
    report = null;
    persist();
    update();
  }

  undoButton.addEventListener("click", () => {
    if (!history.length) return;
    order = history.pop();
    report = null;
    persist();
    update();
  });
  game.querySelector("[data-reset]").addEventListener("click", () => change(initial));
  verifyButton.addEventListener("click", () => {
    report = verifyOrder(puzzle, order, language);
    if (report.kind === "success") {
      completed = true;
      solutionOrder = order;
      persist();
    }
    update();
    if (report.kind === "success") nextLink.focus({ preventScroll: true });
  });

  if (replay) persist();
  update();
  showGame(game);
}

function showSolution(game, puzzle, draft, order = initialPhotoOrder(puzzle)) {
  game.dataset.view = "solution";
  game.querySelector(".control-panel").hidden = true;
  game.querySelector("[data-solution-bar]").hidden = false;
  const shots = game.querySelector("[data-shots]");
  for (const [position, photo] of order.entries()) {
    const view = renderBoard(puzzle, photo);
    if (puzzle.mode === "chronology") view.counter.textContent = copy.sequence.position(position + 1, order.length);
    paintBoard(puzzle, photo, view, draft[photo]);
    shots.append(view.shot);
  }
  showGame(game);
}

async function openGame(game) {
  const puzzle = puzzles.find(level => level.id === game.dataset.game);
  const saved = loadProgress(puzzle);
  const url = new URL(location.href);
  const replay = url.searchParams.has("rejouer");
  const wantsSolution = url.searchParams.has("solution");
  const chronology = puzzle.mode === "chronology";
  if (wantsSolution && saved.completed && !replay) {
    if (chronology && verifyOrder(puzzle, saved.solutionOrder, language).kind === "success") {
      showSolution(game, puzzle, saved.draft, saved.solutionOrder);
      return;
    }
    if (!chronology) {
      let solution = savedSolution(puzzle, saved);
      if (!solution) {
        try {
          const { findSolution } = await import("./solver.js");
          solution = findSolution(puzzle, language);
        } catch {
          // A cached draft remains playable if the solution module is unavailable.
        }
      }
      if (saved.generation !== progressGeneration()) return;
      if (solution) {
        saveProgress(puzzle, { ...saved, solution });
        showSolution(game, puzzle, solution);
        return;
      }
    }
  }
  if (replay || wantsSolution) {
    url.searchParams.delete("rejouer");
    url.searchParams.delete("solution");
    history.replaceState(history.state, "", url);
  }
  if (chronology) playChronology(game, puzzle, saved, replay);
  else play(game, puzzle, saved, replay);
}

const home = document.querySelector("[data-home]");
const game = document.querySelector("[data-game]");
const openedGeneration = progressGeneration();

function refreshProgress() {
  if (home) startHome(home);
  if (game) location.reload();
}

bindProgressReset(refreshProgress);
window.addEventListener("storage", event => {
  if (event.key === progressResetKey || event.key === null) refreshProgress();
});

function followLanguagePreference() {
  const preferredLanguage = getSetting("language");
  if ((preferredLanguage !== "fr" && preferredLanguage !== "en") || preferredLanguage === language) return false;
  const destination = settings.querySelector(`[data-language="${preferredLanguage}"]`);
  const url = new URL(destination.href);
  url.search = location.search;
  url.hash = location.hash;
  location.replace(url);
  return true;
}

window.addEventListener("pageshow", event => {
  if (!event.persisted || followLanguagePreference()) return;
  if (home) startHome(home);
  if (game && openedGeneration !== progressGeneration()) location.reload();
});
if (!followLanguagePreference()) {
  if (home) {
    for (const filter of home.querySelectorAll("[data-world-filter]")) {
      filter.addEventListener("click", () => {
        worldFilter = filter.dataset.worldFilter;
        startHome(home);
      });
    }
    startHome(home);
  }
  if (game) openGame(game);
}
