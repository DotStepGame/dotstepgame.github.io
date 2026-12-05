import { puzzles, puzzlePath, tutorials } from "./campaign.js";
import {
  boardDimensions, coordinate, emptyDraft, inspectStructure, loadProgress, photoMarkers, portalEndpoints, saveProgress, verify,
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

for (const link of settings.querySelectorAll("[data-language]")) {
  link.addEventListener("click", event => {
    storeSetting("language", link.dataset.language);
    if (link.dataset.language === language) event.preventDefault();
    else if (location.hash) link.hash = location.hash;
  });
}

function startHome(home) {
  const progress = new Map(puzzles.map(puzzle => [puzzle.id, loadProgress(puzzle)]));
  for (const link of home.querySelectorAll("[data-level-link]")) {
    const saved = progress.get(link.dataset.levelLink);
    const puzzle = puzzles.find(entry => entry.id === link.dataset.levelLink);
    const placed = saved.draft.some((frame, photo) =>
      frame.some((cell, index) => cell.length && !puzzle.clues[photo][index]),
    );
    if (saved.completed) {
      link.dataset.completed = "true";
      link.querySelector(".level-action").textContent = copy.replay;
    } else if (placed) {
      link.querySelector(".level-action").textContent = copy.resume;
    }
  }

  const solvedLessons = tutorials.filter(puzzle => progress.get(puzzle.id).completed).length;
  const solvedLevels = puzzles.filter(puzzle => !tutorials.includes(puzzle) && progress.get(puzzle.id).completed).length;
  home.querySelector("[data-lesson-progress]").textContent = `${solvedLessons}/${tutorials.length} ${copy.solved}`;
  home.querySelector("[data-world-progress]").textContent = `${solvedLevels}/${puzzles.length - tutorials.length} ${copy.solved}`;

  const start = home.querySelector("[data-start]");
  const nextLesson = tutorials.find(puzzle => !progress.get(puzzle.id).completed);
  if (!nextLesson) {
    start.href = "#mondes";
    start.textContent = copy.choosePuzzle;
    home.querySelector(".intro-actions .button-outline").hidden = true;
  } else if (solvedLessons > 0) {
    start.href = `./${puzzlePath(nextLesson)}`;
    start.textContent = copy.resumeTutorial;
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
  const title = make("h2", "", `${copy.photo} ${photo + 1}`);
  const missing = puzzle.missingPhoto === photo;
  if (missing) title.append(" ", make("span", "shot-tag", copy.illegible));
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
      button.disabled = Boolean(puzzle.clues[photo][index]);
      button.tabIndex = -1;
      button.dataset.index = index;
      const marker = markers.get(index);
      if (marker) button.dataset.marker = marker.kind;
      button.toggleAttribute("data-anchor", anchors.has(index));
      button.toggleAttribute("data-fire", fire.has(index));
      button.toggleAttribute("data-fragile", fragile.has(index));
      button.addEventListener("click", () => editCell(photo, index));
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
  return { shot, cells, counter, rows, columns, markers, anchors, fire };
}

function play(game) {
  const puzzle = puzzles.find(level => level.id === game.dataset.game);
  const { columns: width } = boardDimensions(puzzle);
  const saved = loadProgress(puzzle);
  let draft = saved.draft;
  let completed = saved.completed;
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

  const tools = [...puzzle.colors, "erase"].map((tool, index) => {
    const label = colors[tool] ?? copy.erase;
    const button = make("button", "tool");
    button.type = "button";
    button.dataset.tool = tool;
    button.setAttribute("aria-label", label);
    if (tool === "erase") button.title = copy.eraseTitle;
    const key = make("kbd", "", tool === "erase" ? "E" : index + 1);
    key.setAttribute("aria-hidden", "true");
    const caption = make("span", "tool-caption");
    caption.append(make("span", "tool-name", label));
    button.append(tool === "erase" ? make("span", "eraser-icon", "⌫") : token(tool), caption, key);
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
    palette.append(button);
    return button;
  });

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
    if (activeTool === "erase" && !current.length) return;
    const updated = activeTool === "erase" ? [] : puzzle.colors.filter(color => (color === activeTool) !== current.includes(color));
    const next = draft.map((frame, shot) =>
      shot === photo ? frame.map((cell, square) => square === index ? updated : cell) : frame,
    );
    change(next);
  }

  function persist() {
    storageNote.hidden = saveProgress(puzzle, draft, completed);
  }

  function change(next) {
    history.push(draft);
    draft = next;
    report = null;
    persist();
    update();
  }

  function undo() {
    const previous = history.pop();
    if (!previous) return;
    draft = previous;
    report = null;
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
      for (const [index, button] of view.cells.entries()) {
        const contents = draft[photo][index];
        const marker = view.markers.get(index);
        const anchor = view.anchors.has(index);
        const burning = view.fire.has(index);
        const fragile = button.hasAttribute("data-fragile");
        const portal = portals.get(index);
        if (portal) {
          button.dataset.portalSide = portal.side;
          button.dataset.gate = portal.label;
        }
        const description = contents.map(color => colors[color]).join(", ") || (marker ? copy.unknown : copy.empty);
        const label = [`${copy.photo} ${photo + 1}`, coordinate(index, width), description];
        if (puzzle.clues[photo][index]) label.push(copy.fixed);
        if (marker?.kind === "tracer") label.push(`${copy.badge} ${marker.label}`);
        if (marker?.kind === "occupied") label.push(copy.occupied);
        if (anchor) label.push(copy.anchor);
        if (burning) label.push(copy.fire);
        if (fragile) label.push(copy.fragile);
        if (portal) label.push(`${copy.portal} ${portal.label}`, `${copy.exit} ${coordinate(portal.exit, width)}`);
        button.setAttribute("aria-label", label.join(", "));
        button.toggleAttribute("data-selected-color", contents.includes(activeTool));
        button.toggleAttribute("data-conflict", Boolean(report?.cells?.some(([shot, square]) => shot === photo && square === index)));
        if (contents.length > 1) {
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
  game.querySelector("[data-reset]").addEventListener("click", () => change(emptyDraft(puzzle)));
  verifyButton.addEventListener("click", () => {
    report = verify(puzzle, draft, language);
    if (report.kind === "success") {
      completed = true;
      persist();
    }
    update();
    if (report.kind === "success") nextLink.focus({ preventScroll: true });
  });

  document.addEventListener("keydown", event => {
    if (rules.open || settings.open) return;
    if ((event.ctrlKey || event.metaKey) && !event.shiftKey && event.key.toLowerCase() === "z" && history.length) {
      event.preventDefault();
      undo();
    } else if (!event.ctrlKey && !event.metaKey && !event.altKey) {
      if (event.code === "KeyE") selectTool("erase");
      const digit = /^Digit([1-8])$/.exec(event.code);
      if (digit && puzzle.colors[Number(digit[1]) - 1]) selectTool(puzzle.colors[Number(digit[1]) - 1]);
    }
  });

  selectTool(activeTool);
  update();
  game.querySelector("[data-loading]").hidden = true;
  game.querySelector("[data-game-content]").hidden = false;
}

const home = document.querySelector("[data-home]");
const game = document.querySelector("[data-game]");
function followLanguagePreference() {
  const preferredLanguage = getSetting("language");
  if ((preferredLanguage !== "fr" && preferredLanguage !== "en") || preferredLanguage === language) return false;
  const destination = settings.querySelector(`[data-language="${preferredLanguage}"]`);
  location.replace(destination.href + location.hash);
  return true;
}

window.addEventListener("pageshow", event => {
  if (event.persisted) followLanguagePreference();
});
if (!followLanguagePreference()) {
  if (home) startHome(home);
  if (game) play(game);
}
