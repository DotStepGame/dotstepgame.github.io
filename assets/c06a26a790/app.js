import { achievementGroups, achievements, achievementsForShare, achievementTints, collectAchievements, trackPlayFeats } from "./achievements.js";
import { bindBackup } from "./backup-ui.js";
import { progressTotals, publicGameUrl, puzzles, puzzlePath, puzzleSection, tableProgress, tutorials } from "./campaign.js";
import { dailyPuzzlesByDate } from "./daily-levels.js";
import { bindDailyCard } from "./daily-ui.js";
import { dailyDate, dailyStats, watchDailyDate } from "./daily.js";
import {
  boardDimensions, coordinate, emptyDraft, hasDraftProgress, hasOngoingDraft, initialPhotoOrder, inspectStructure, levelStorageKey, loadProgress, photoMarkers,
  portalEndpoints, preferenceStorageKey, progressGeneration, progressResetKey, readDailyHistory, resetProgress, restoreDraft, saveProgress, verify, verifyOrder,
} from "./engine.js";
import { copyFor } from "./i18n.js";
import { collectionIcon, iconMarkup } from "./icons.js";
import { collectionName, tokenClues } from "./mechanics.js";
import { getSetting, settingKey, storeSetting } from "./preferences.js";
import { bindProgressShare } from "./progress-share.js";
import { createTrajectory } from "./trajectory.js";

const language = document.documentElement.lang;
const copy = copyFor(language);
const colors = copy.colors;
const tokenShortcuts = "1234567890";

function bindDialog(id, onOpen) {
  const dialog = document.getElementById(`${id}-dialog`);
  let opener = document.getElementById(`open-${id}`);
  for (const button of document.querySelectorAll(`#open-${id}, [data-open-dialog="${id}"]`)) {
    button.addEventListener("click", () => {
      opener = button;
      dialog.showModal();
      onOpen?.();
    });
  }
  dialog.addEventListener("click", event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener("close", () => opener.focus({ preventScroll: true }));
  return dialog;
}

const rules = bindDialog("rules");
const settings = bindDialog("settings");
const achievementDialog = bindDialog("achievements", () => syncAchievements());
const shareDialog = bindDialog("progress-share", () => syncAchievements());
const backupDialog = bindDialog("backup", () => backupControls.syncUndo());
const backupControls = bindBackup(backupDialog, copy.backup, language);
const shareUrl = new URL(language === "en" ? "en/" : "", publicGameUrl).href;
const showProgressShare = bindProgressShare(shareDialog, copy, shareUrl);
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
    apply(getSetting(name));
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
    if (event.key === settingKey(name) || event.key === preferenceStorageKey(progressGeneration())) sync();
  });
}

bindSetting("hand", "hand");
bindSetting("token-display", "tokenDisplay");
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
let progressFilter = "all";
const collapsedTables = new Set();
const collapsedTablesKey = "dotstep:collapsed-tables:v1";

function updateWorldDisclosure(panel, completed) {
  const toggle = panel.querySelector("[data-world-toggle]");
  const collapsed = completed && collapsedTables.has(panel.id);
  panel.toggleAttribute("data-collapsed", collapsed);
  panel.querySelector(".level-list").hidden = collapsed;
  toggle.hidden = !completed;
  toggle.setAttribute("aria-expanded", String(!collapsed));
  toggle.querySelector(".visually-hidden").textContent = collapsed ? copy.showWorldLevels : copy.hideWorldLevels;
}

function alignCollapsedTables(home) {
  const grid = home.querySelector(".world-grid");
  let height = 0;
  for (const header of grid.querySelectorAll(".world-panel[data-collapsed]:not([hidden]) > header")) {
    const heading = header.querySelector(".world-heading").getBoundingClientRect();
    const description = header.querySelector("p").getBoundingClientRect();
    height = Math.max(height, description.bottom - heading.top);
  }
  grid.style.setProperty("--collapsed-table-header-height", `${Math.ceil(height)}px`);
}

function bindWorldDisclosures(home) {
  try {
    const saved = JSON.parse(sessionStorage.getItem(collapsedTablesKey));
    if (Array.isArray(saved)) for (const id of saved) collapsedTables.add(id);
  } catch {}
  const resize = new ResizeObserver(() => alignCollapsedTables(home));
  for (const toggle of home.querySelectorAll("[data-world-toggle]")) {
    const panel = toggle.closest(".world-panel");
    resize.observe(panel.querySelector(".world-heading"));
    resize.observe(panel.querySelector("header > p"));
    toggle.addEventListener("click", () => {
      if (!panel.hasAttribute("data-complete")) return;
      if (!collapsedTables.delete(panel.id)) collapsedTables.add(panel.id);
      updateWorldDisclosure(panel, true);
      alignCollapsedTables(home);
      try { sessionStorage.setItem(collapsedTablesKey, JSON.stringify([...collapsedTables])); } catch {}
    });
  }
}

function startHome(home) {
  const progress = new Map(puzzles.map(puzzle => [puzzle.id, loadProgress(puzzle)]));
  const tables = tableProgress(progress);
  const startedTables = new Set();
  syncAchievements(progress, tables);
  for (const link of home.querySelectorAll("[data-level-link]")) {
    const saved = progress.get(link.dataset.levelLink);
    const puzzle = puzzles.find(entry => entry.id === link.dataset.levelLink);
    const card = link.closest(".level-card");
    const started = hasOngoingDraft(puzzle, saved);
    if (started || saved.checkpoint) startedTables.add(puzzleSection(puzzle));
    const replay = saved.completed && !started;
    const action = replay ? copy.replay : started ? copy.resume : copy.play;
    const title = card.querySelector(".level-caption strong").textContent;
    card.toggleAttribute("data-completed", saved.completed);
    card.toggleAttribute("data-resumed", started);
    card.querySelector(".level-clock").hidden = !started;
    card.querySelector(".level-check").hidden = !saved.completed;
    link.textContent = action;
    link.setAttribute("aria-label", `${action} · ${title}`);
    link.href = `./${puzzlePath(puzzle)}${replay ? "?rejouer" : ""}`;
  }

  const solvedLessons = tutorials.filter(puzzle => progress.get(puzzle.id).completed).length;
  home.querySelector("[data-lesson-progress]").textContent = `${solvedLessons}/${tutorials.length} ${copy.solved}`;
  home.querySelector("#apprendre").toggleAttribute("data-complete", solvedLessons === tutorials.length);
  const visibleTables = tables.filter(table => {
    if (worldFilter !== "all" && worldFilter !== table.mode) return false;
    if (progressFilter === "all") return true;
    if (progressFilter === "unfinished") return !table.done;
    const state = table.done ? "done" : (table.solved || startedTables.has(table.id)) ? "started" : "new";
    return progressFilter === state;
  });
  for (const table of tables) {
    const panel = home.querySelector(`#${table.id}`);
    const counter = panel.querySelector("[data-world-count]");
    counter.textContent = `${table.solved}/${table.size}`;
    counter.toggleAttribute("data-complete", table.done);
    panel.toggleAttribute("data-complete", table.done);
    updateWorldDisclosure(panel, table.done);
    panel.hidden = !visibleTables.includes(table);
  }
  alignCollapsedTables(home);
  const totals = progressTotals(visibleTables);
  home.querySelector("[data-level-progress]").textContent = `${totals.solvedLevels}/${totals.totalLevels}`;
  home.querySelector("[data-world-progress]").textContent = `${totals.completedTables}/${totals.totalTables}`;
  for (const filter of home.querySelectorAll("[data-world-filter]")) {
    filter.setAttribute("aria-pressed", String(filter.dataset.worldFilter === worldFilter));
  }
  for (const filter of home.querySelectorAll("[data-progress-filter]")) {
    filter.setAttribute("aria-pressed", String(filter.dataset.progressFilter === progressFilter));
  }
  home.querySelector("[data-filter-empty]").hidden = visibleTables.length > 0;

  try {
    localStorage.setItem("dotstep:storage-test", "1");
    localStorage.removeItem("dotstep:storage-test");
  } catch {
    home.querySelector("[data-storage-note]").textContent = copy.noStorage;
  }
}

function bindIntroDemo(home) {
  const demo = home.querySelector("[data-demo]");
  const disclosure = home.querySelector("#intro-demo");
  const toggle = home.querySelector("[data-toggle-demo]");
  const button = demo.querySelector("[data-demo-reveal]");
  const answer = demo.querySelector("#demo-answer");
  const status = demo.querySelector("[data-demo-status]");
  const middlePhoto = demo.querySelector("[data-demo-complete-label]");
  const initialLabel = middlePhoto.getAttribute("aria-label");

  function showDemo(open) {
    disclosure.hidden = !open;
    toggle.setAttribute("aria-expanded", String(open));
  }
  function openTutorialLink() {
    if (location.hash !== "#apprendre") return;
    showDemo(true);
    requestAnimationFrame(() => home.querySelector("#apprendre").scrollIntoView());
  }
  toggle.addEventListener("click", () => showDemo(disclosure.hidden));
  window.addEventListener("hashchange", openTutorialLink);
  openTutorialLink();

  button.addEventListener("click", () => {
    const revealed = answer.hidden;
    answer.hidden = !revealed;
    demo.toggleAttribute("data-revealed", revealed);
    button.setAttribute("aria-expanded", String(revealed));
    button.textContent = revealed ? copy.demo.hide : copy.demo.show;
    status.textContent = revealed ? copy.demo.route : copy.demo.ask;
    middlePhoto.setAttribute("aria-label", revealed ? middlePhoto.dataset.demoCompleteLabel : initialLabel);
  });
}

function make(tag, className, value) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (value) node.textContent = value;
  return node;
}

function achievementEmblem(item, index, tiers) {
  const emblem = make("span", item.streak ? "achievement-streak-emblem" : "achievement-emblem");
  emblem.setAttribute("aria-hidden", "true");
  if (item.milestone) {
    emblem.dataset.milestone = item.milestone;
    const dots = make("span", "milestone-dots");
    for (let dot = 0; dot < tiers; dot++) {
      const bead = make("i");
      bead.toggleAttribute("data-filled", dot <= index);
      dots.append(bead);
    }
    emblem.append(make("strong", "", item.milestone), dots);
  } else {
    const glyph = make("span", "achievement-icon");
    glyph.innerHTML = iconMarkup(item.icon);
    emblem.append(glyph);
    if (item.streak) {
      emblem.dataset.streak = item.streak;
      glyph.style.setProperty("--flame-scale", 0.66 + 0.34 * index / Math.max(1, tiers - 1));
      emblem.append(make("strong", "", item.streak));
    }
  }
  return emblem;
}

function achievementGrid(items, layout, label) {
  const grid = make("ul", "achievement-grid");
  grid.setAttribute("role", "list");
  if (layout) grid.dataset.layout = layout;
  if (label) grid.setAttribute("aria-label", label);
  const details = layout ? make("div", "achievement-details") : null;
  if (details) details.hidden = true;
  let openTile;

  for (const [index, item] of items.entries()) {
    const [name] = item[language];
    const card = make("li", "achievement-card");
    card.dataset.achievement = item.id;
    card.style.setProperty("--badge-tint", achievementTints[item.tone]);
    const emblem = achievementEmblem(item, index, items.length);
    const wording = make("div", "achievement-copy");
    wording.id = `achievement-copy-${item.id}`;
    wording.append(make("h4", "achievement-name", name), make("p", "achievement-condition"), make("span", "achievement-state"));
    if (details) {
      const button = make("button", "achievement-tile");
      button.type = "button";
      const threshold = item.streak ? copy.daily.days(item.streak) : `${item.milestone} ${copy.solvedLevels}`;
      button.title = `${name} · ${threshold}`;
      button.setAttribute("aria-expanded", "false");
      button.setAttribute("aria-controls", wording.id);
      button.append(emblem);
      if (item.milestone) button.append(make("span", "achievement-tile-name", name));
      wording.hidden = true;
      wording.style.setProperty("--badge-tint", achievementTints[item.tone]);
      button.addEventListener("click", () => {
        const opening = openTile?.button !== button;
        if (openTile) {
          openTile.button.setAttribute("aria-expanded", "false");
          openTile.wording.hidden = true;
        }
        openTile = opening ? { button, wording } : null;
        button.setAttribute("aria-expanded", String(opening));
        wording.hidden = !opening;
        details.hidden = !opening;
      });
      card.append(button);
      details.append(wording);
    } else {
      card.append(emblem, wording);
    }
    grid.append(card);
  }
  if (!details) return grid;
  const section = document.createDocumentFragment();
  section.append(grid, details);
  return section;
}

function mountAchievementCollection(container) {
  for (const group of achievementGroups) {
    const section = make("section", "achievement-group");
    section.append(make("h3", "", group[language]), achievementGrid(group.badges, group.layout));
    for (const subgroup of group.subgroups ?? []) {
      section.append(achievementGrid(subgroup.badges, subgroup.layout, subgroup[language]));
    }
    container.append(section);
  }
}

function syncAchievements(progress = new Map(puzzles.map(puzzle => [puzzle.id, loadProgress(puzzle)])), tables = tableProgress(progress)) {
  const { earned, added } = collectAchievements(progress, tables);
  if (!achievementDialog.open && !shareDialog.open) return added;

  const totals = progressTotals(tables);
  if (achievementDialog.open) {
    const list = achievementDialog.querySelector("[data-achievement-list]");
    if (!list.firstElementChild) mountAchievementCollection(list);
    achievementDialog.querySelector("[data-collection-level-count]").textContent = `${totals.solvedLevels}/${totals.totalLevels}`;
    achievementDialog.querySelector("[data-collection-table-count]").textContent = `${totals.completedTables}/${totals.totalTables}`;
    achievementDialog.querySelector("[data-achievement-count]").textContent = `${earned.size}/${achievements.length}`;
    for (const item of achievements) {
      const card = list.querySelector(`[data-achievement="${item.id}"]`);
      const wording = document.getElementById(`achievement-copy-${item.id}`);
      const unlocked = earned.has(item.id);
      const status = unlocked ? copy.achievements.earned : copy.achievements.locked;
      card.toggleAttribute("data-earned", unlocked);
      wording.toggleAttribute("data-earned", unlocked);
      const condition = wording.querySelector(".achievement-condition");
      condition.toggleAttribute("data-masked", !unlocked);
      if (unlocked) condition.textContent = item[language][1];
      else condition.replaceChildren(make("span", "visually-hidden", copy.achievements.hiddenCondition));
      wording.querySelector(".achievement-state").textContent = status;
      const tile = card.querySelector(".achievement-tile");
      if (tile) tile.setAttribute("aria-label", `${tile.title} · ${status}`);
    }
  }
  if (shareDialog.open) {
    showProgressShare({ ...totals, ...achievementsForShare(earned, language), daily: dailyStats(readDailyHistory()) });
  }
  return added;
}

function announceAchievements(game) {
  const added = syncAchievements();
  const note = game.querySelector("[data-unlock-note]");
  note.hidden = added.length === 0;
  note.textContent = added.length ? copy.achievements.unlocked(added.length, added.map(item => item[language][0]).join(" · ")) : "";
}

function openAttempt(puzzle, saved, replay) {
  const started = hasDraftProgress(puzzle, saved);
  return replay
    ? { restarted: saved.completed || started, resumed: false }
    : { restarted: saved.restarted, resumed: hasOngoingDraft(puzzle, saved) };
}

function token(color, focusColor) {
  const mark = make("span", "token");
  mark.dataset.color = color;
  mark.dataset.letter = copy.letters[color];
  mark.toggleAttribute("data-dimmed", Boolean(focusColor && focusColor !== color));
  mark.setAttribute("aria-hidden", "true");
  mark.append(make("i"));
  return mark;
}

function bindBoardDisplay(game, shots, update) {
  const highlight = game.querySelector("[data-highlight-tokens]");
  const trajectory = game.querySelector("[data-trajectory]");
  const draw = createTrajectory(shots);
  for (const [input, preference] of [[highlight, "highlight-tokens"], [trajectory, "trajectory"]]) {
    input.checked = getSetting(preference) === "true";
    input.addEventListener("change", () => {
      storeSetting(preference, String(input.checked));
      update();
    });
  }
  return color => {
    draw(trajectory.checked ? color : null);
    return highlight.checked ? color : null;
  };
}

function bindMechanics(game) {
  const explainer = game.querySelector("#mechanic-explainer");
  if (!explainer) return;
  const buttons = [...game.querySelectorAll("[data-mechanic-description]")];
  for (const button of buttons) {
    button.addEventListener("click", () => {
      const open = button.getAttribute("aria-expanded") !== "true";
      for (const option of buttons) option.setAttribute("aria-expanded", String(open && option === button));
      explainer.hidden = !open;
      if (open) {
        explainer.style.setProperty("--mechanic-ink", button.style.getPropertyValue("--mechanic-ink"));
        explainer.querySelector("strong").textContent = button.getAttribute("aria-label") + " · ";
        explainer.querySelector("p").textContent = button.dataset.mechanicDescription;
      }
    });
    button.addEventListener("keydown", event => {
      if (event.key === "Escape" && !explainer.hidden) {
        explainer.hidden = true;
        for (const option of buttons) option.setAttribute("aria-expanded", "false");
      }
    });
  }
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
  const collectibles = new Set(puzzle.collection?.cells ?? []);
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
      button.toggleAttribute("data-collection", collectibles.has(index));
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
  shot.dataset.photo = photo;
  shot.toggleAttribute("data-missing", missing);
  shot.append(header, board);
  return { shot, cells, counter, rows, columns, markers, anchors, fire, photoName, letter };
}

function paintBoard(puzzle, photo, view, frame, {
  crosses = [], focusColor, conflicts = [], portals = portalEndpoints(puzzle),
} = {}) {
  const { columns: width } = boardDimensions(puzzle);
  const collectibleName = collectionName(puzzle, copy, 1);
  const collectibleIcon = collectionIcon(puzzle);
  for (const [index, button] of view.cells.entries()) {
    const contents = frame[index];
    const crossed = crosses.includes(index);
    const marker = view.markers.get(index);
    const anchor = view.anchors.has(index);
    const burning = view.fire.has(index);
    const fragile = button.hasAttribute("data-fragile");
    const collectible = button.hasAttribute("data-collection");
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
    if (marker) label.push(copy.occupied);
    if (anchor) label.push(copy.anchor);
    if (burning) label.push(copy.fire);
    if (fragile) label.push(copy.fragile);
    if (collectible) label.push(copy.collectible, collectibleName);
    if (portal) label.push(`${copy.portal} ${portal.label}`, `${copy.exit} ${coordinate(portal.exit, width)}`);
    button.setAttribute("aria-label", label.join(", "));
    button.toggleAttribute("data-selected-color", contents.includes(focusColor));
    button.toggleAttribute("data-conflict", conflicts.some(([shot, square]) => shot === photo && square === index));
    if (crossed) {
      const cross = make("span", "cell-cross");
      cross.setAttribute("aria-hidden", "true");
      button.replaceChildren(cross);
    } else if (contents.length > 1) {
      const candidates = make("span", "candidates");
      candidates.dataset.count = contents.length;
      candidates.append(...contents.map(color => token(color, focusColor)));
      button.replaceChildren(candidates);
    } else {
      button.replaceChildren(...contents.map(color => token(color, focusColor)));
    }
    if (marker?.kind === "tracer") {
      const badge = make("span", "tracer-marker", marker.label);
      badge.dataset.badge = marker.label;
      badge.setAttribute("aria-hidden", "true");
      button.append(badge);
    }
    if (anchor) {
      const icon = make("span", "feature-marker anchor-marker", "⚓︎");
      icon.setAttribute("aria-hidden", "true");
      button.append(icon);
    }
    if (burning) {
      const icon = make("span", "feature-marker fire-marker");
      icon.setAttribute("aria-hidden", "true");
      button.append(icon);
    }
    if (fragile) {
      const crack = make("span", "feature-marker fragile-marker");
      crack.setAttribute("aria-hidden", "true");
      button.append(crack);
    }
    if (collectible) {
      const item = make("span", "collection-marker");
      item.innerHTML = iconMarkup(collectibleIcon);
      button.append(item);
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
  const count = game.dataset.photoCount;
  if ((count !== "2" && count !== "3") || game.matches("[data-controls-layout], [data-chronology], [data-view]") || !window.ResizeObserver) return;

  const panel = game.querySelector(".control-panel");
  const workspace = game.querySelector(".board-workspace");
  const intro = game.querySelector(".game-intro");
  const tools = count === "2" ? panel.querySelector(".control-tools") : null;
  const setHeight = height => panel.style.setProperty("--palette-board-height", `${height}px`);
  const alignPalette = () => {
    if (tools) {
      game.removeAttribute("data-palette-raised");
      setHeight(workspace.getBoundingClientRect().height);
      if (tools.scrollHeight <= tools.clientHeight + 1 || getComputedStyle(tools).overflowY !== "auto") return;
      game.setAttribute("data-palette-raised", "");
    }
    setHeight(workspace.getBoundingClientRect().bottom - intro.getBoundingClientRect().top);
  };
  const observer = new ResizeObserver(() => requestAnimationFrame(alignPalette));
  observer.observe(intro);
  observer.observe(workspace);
  observer.observe(game.querySelector(".game-tools"));
  if (tools) {
    observer.observe(tools);
    observer.observe(panel.querySelector(".validation"));
  }
  alignPalette();
}

function showVictory(game, solved) {
  game.toggleAttribute("data-won", solved);
  game.querySelector("[data-victory]").hidden = !solved;
  game.querySelector("[data-next]").hidden = !solved;
}

function fitPaletteUnderBoards(palette, choices) {
  const alternate = choices.childElementCount % 2 === 0 ? "paired" : "wrapped";
  if (!choices.querySelector(".tool-track")) {
    palette.dataset.paletteLayout = alternate;
    return;
  }

  const wideScreen = window.matchMedia("(min-width: 761px)");
  let measuredWidth;
  const fit = () => {
    const width = palette.clientWidth;
    if (width === measuredWidth) return;
    measuredWidth = width;
    delete palette.dataset.paletteLayout;
    if (!wideScreen.matches) return;
    const first = choices.firstElementChild.getBoundingClientRect();
    const last = choices.lastElementChild.getBoundingClientRect();
    if (last.top > first.top + 1) palette.dataset.paletteLayout = alternate;
  };
  fit();
  if (window.ResizeObserver) new ResizeObserver(fit).observe(palette);
}

function savedSolution(puzzle, progress) {
  if (!progress.completed) return null;
  const drafts = progress.solution ? [restoreDraft(puzzle, progress.solution), progress.draft] : [progress.draft];
  return drafts.find(draft => verify(puzzle, draft, language).kind === "success") ?? null;
}

function appendTokenClues(puzzle, color, control) {
  const { track, jump, links } = tokenClues(puzzle, color);
  const descriptions = [];
  if (track || jump) {
    const details = make("span", "tool-track");
    details.id = `trajet-${color}`;
    if (jump) {
      details.append(make("span", "tool-shape", jump === "all" ? copy.jumps.permanent : copy.jumps.variable));
      for (const photo of Array.isArray(jump) ? jump : []) {
        details.append(make("span", "", copy.photosRange(photo + 1, photo + 2)));
      }
    }
    if (track?.shape) details.append(make("span", "tool-shape", copy.shapes[track.shape].label));
    if (track?.first) details.append(make("span", "", copy.directions[track.first]));
    if (track?.from !== undefined) details.append(make("span", "", copy.photosRange(track.from + 1, track.from + 3)));
    if (track?.passages !== undefined) {
      details.append(make("span", "tool-shape", copy.portalCount(track.passages)));
    }
    if (track?.anchorCount !== undefined) {
      details.append(make("span", "tool-shape", copy.anchorCount(track.anchorCount)));
    }
    control.append(details);
    control.dataset.track = jump ? "jump" : track.shape ?? (track.passages !== undefined ? "portal" : "anchor");
    descriptions.push(details.id);
  }
  for (const { colors: linkedColors, relation } of links) {
    const partner = linkedColors.find(linked => linked !== color);
    const details = make("span", "tool-track tool-link");
    details.dataset.relation = relation;
    details.id = `lien-${color}-${descriptions.length + 1}`;
    details.append(make("span", "tool-shape", copy.links[relation].label), make("span", "", copy.linkedWith(colors[partner])));
    control.append(details);
    descriptions.push(details.id);
  }
  return descriptions;
}

function play(game, puzzle, saved, replay) {
  let { draft, crosses, completed } = saved;
  const { generation } = saved;
  let attempt = openAttempt(puzzle, saved, replay);
  const sessionFeats = trackPlayFeats(saved.feats);
  let solution = savedSolution(puzzle, saved);
  if (replay) {
    draft = emptyDraft(puzzle);
    crosses = puzzle.clues.map(() => []);
  }
  let activeTool = puzzle.colors[0];
  const savedResult = completed ? verify(puzzle, draft, language) : null;
  let report = savedResult?.kind === "success" ? savedResult : null;
  const history = [];
  let crossStroke = null;
  const palette = game.querySelector("[data-palette]");
  const undoButton = game.querySelector("[data-undo]");
  const verifyButton = game.querySelector("[data-verify]");
  const nextLink = game.querySelector("[data-next]");
  const readiness = game.querySelector("[data-readiness]");
  const feedback = game.querySelector("[data-feedback]");
  const storageNote = game.querySelector("[data-storage-note]");
  const saveCheckpoint = game.querySelector("[data-save-checkpoint]");
  const restoreCheckpoint = game.querySelector("[data-restore-checkpoint]");
  const portals = portalEndpoints(puzzle);

  const shots = game.querySelector("[data-shots]");
  const views = puzzle.clues.map((_, photo) => renderBoard(puzzle, photo, editCell));
  shots.append(...views.map(view => view.shot));
  const showBoardFocus = bindBoardDisplay(game, shots, update);

  const annotationTools = {
    erase: { label: copy.erase, title: copy.eraseTitle, key: "E", symbol: "⌫" },
    cross: { label: copy.cross, title: copy.crossTitle, key: "X", symbol: "×" },
  };
  const annotations = make("div", "annotation-tools");
  const choices = make("div", "palette-colors");
  const tools = [...puzzle.colors, ...Object.keys(annotationTools)].map((tool, index) => {
    const annotation = annotationTools[tool];
    const label = annotation?.label ?? colors[tool];
    const button = make("button", "tool");
    button.type = "button";
    button.dataset.tool = tool;
    button.setAttribute("aria-label", label);
    if (annotation) button.title = annotation.title;
    const shortcut = annotation?.key ?? tokenShortcuts[index];
    const key = make("kbd", "", shortcut);
    if (shortcut) button.setAttribute("aria-keyshortcuts", shortcut);
    key.setAttribute("aria-hidden", "true");
    const header = make("span", "tool-header");
    const icon = annotation ? make("span", "tool-icon", annotation.symbol) : token(tool);
    icon.setAttribute("aria-hidden", "true");
    header.append(icon, make("span", "tool-name", label), key);
    button.append(header);
    const descriptions = appendTokenClues(puzzle, tool, button);
    if (descriptions.length) button.setAttribute("aria-describedby", descriptions.join(" "));
    button.addEventListener("click", () => selectTool(tool));
    (annotation ? annotations : choices).append(button);
    return button;
  });
  palette.append(choices, annotations);

  function selectTool(tool) {
    finishCrossStroke();
    activeTool = tool;
    shots.toggleAttribute("data-cross-tool", tool === "cross");
    for (const button of tools) button.setAttribute("aria-pressed", String(button.dataset.tool === activeTool));
    update();
  }

  function editCell(photo, index) {
    if (puzzle.clues[photo][index]) return;
    finishCrossStroke();
    const current = draft[photo][index];
    const crossed = crosses[photo].includes(index);
    if (activeTool === "cross") {
      const { nextDraft, nextCrosses } = crossEdits(photo, [index], !crossed);
      change(nextDraft, nextCrosses);
      return;
    }
    const updated = annotationTools[activeTool] ? [] : puzzle.colors.filter(color => (color === activeTool) !== current.includes(color));
    const nextDraft = current.length || updated.length ? draft.map((frame, shot) =>
      shot === photo ? frame.map((cell, square) => square === index ? updated : cell) : frame,
    ) : draft;
    const nextCrosses = crossed ? crosses.map((frame, shot) => shot === photo ? frame.filter(square => square !== index) : frame) : crosses;
    change(nextDraft, nextCrosses);
  }

  function crossEdits(photo, indices, mark) {
    const affected = new Set(indices.filter(index => !puzzle.clues[photo][index] && crosses[photo].includes(index) !== mark));
    if (!affected.size) return { nextDraft: draft, nextCrosses: crosses };
    const clearTokens = mark && [...affected].some(index => draft[photo][index].length);
    const nextDraft = clearTokens ? draft.map((frame, shot) =>
      shot === photo ? frame.map((cell, index) => affected.has(index) ? [] : cell) : frame,
    ) : draft;
    const nextCrosses = crosses.map((frame, shot) => {
      if (shot !== photo) return frame;
      return mark ? [...frame, ...affected] : frame.filter(index => !affected.has(index));
    });
    return { nextDraft, nextCrosses };
  }

  function crossTarget(target) {
    const cell = target?.closest(".cell");
    if (!cell || !shots.contains(cell)) return null;
    return { photo: Number(cell.closest(".shot").dataset.photo), index: Number(cell.dataset.index) };
  }

  function paintCrossStroke(target) {
    const { photo, index } = target;
    const previous = crossStroke.last;
    crossStroke.last = target;
    const { columns } = boardDimensions(puzzle);
    let indices = [index];
    if (previous?.photo === photo) {
      const first = Math.min(previous.index, index);
      const last = Math.max(previous.index, index);
      const step = Math.floor(first / columns) === Math.floor(last / columns) ? 1
        : first % columns === last % columns ? columns : 0;
      if (step) indices = Array.from({ length: (last - first) / step + 1 }, (_, offset) => first + step * offset);
    }
    const { nextDraft, nextCrosses } = crossEdits(photo, indices, crossStroke.mark);
    if (nextDraft === draft && nextCrosses === crosses) return;
    draft = nextDraft;
    crosses = nextCrosses;
    report = null;
    update();
  }

  function finishCrossStroke() {
    if (!crossStroke) return;
    const { pointerId, originalDraft, originalCrosses } = crossStroke;
    crossStroke = null;
    if (shots.hasPointerCapture(pointerId)) shots.releasePointerCapture(pointerId);
    const paintedDraft = draft;
    const paintedCrosses = crosses;
    draft = originalDraft;
    crosses = originalCrosses;
    change(paintedDraft, paintedCrosses);
  }

  shots.addEventListener("pointerdown", event => {
    if (activeTool !== "cross" || crossStroke || event.button !== 0 || !event.isPrimary) return;
    const target = crossTarget(event.target);
    if (!target || puzzle.clues[target.photo][target.index]) return;
    event.preventDefault();
    views[target.photo].cells[target.index].focus({ preventScroll: true });
    shots.setPointerCapture(event.pointerId);
    crossStroke = {
      pointerId: event.pointerId, originalDraft: draft, originalCrosses: crosses,
      mark: !crosses[target.photo].includes(target.index), last: null,
    };
    paintCrossStroke(target);
  });
  shots.addEventListener("pointermove", event => {
    if (crossStroke?.pointerId !== event.pointerId) return;
    const target = crossTarget(document.elementFromPoint(event.clientX, event.clientY));
    if (target) paintCrossStroke(target);
    else crossStroke.last = null;
  });
  for (const name of ["pointerup", "pointercancel", "lostpointercapture"]) {
    shots.addEventListener(name, event => {
      if (crossStroke?.pointerId === event.pointerId) finishCrossStroke();
    });
  }
  shots.addEventListener("click", event => {
    if (activeTool === "cross" && event.detail > 0) event.stopPropagation();
  }, { capture: true });

  function clearColor(color) {
    finishCrossStroke();
    let removed = false;
    const nextDraft = draft.map((frame, photo) => frame.map((cell, index) => {
      if (puzzle.clues[photo][index] || !cell.includes(color)) return cell;
      removed = true;
      return cell.filter(value => value !== color);
    }));
    if (removed) change(nextDraft);
  }

  function persist(solved = false, checkpoint) {
    const stored = saveProgress(puzzle, {
      draft, crosses, completed, solution, checkpoint, generation, restarted: attempt.restarted,
      feats: { ...sessionFeats.earned, ...(solved ? attempt : {}) },
      verified: solved,
    });
    storageNote.hidden = stored;
    return stored;
  }

  function change(nextDraft, nextCrosses = crosses, restarting = false, extraFeat) {
    const earnedExtra = extraFeat && sessionFeats.record(extraFeat);
    if (nextDraft === draft && nextCrosses === crosses) {
      if (earnedExtra && persist()) announceAchievements(game);
      return;
    }
    history.push({ draft, crosses, attempt });
    if (restarting) attempt = { restarted: true, resumed: false };
    report = null;
    sessionFeats.changed();
    draft = nextDraft;
    crosses = nextCrosses;
    const earned = crosses.reduce((total, frame) => total + frame.length, 0) >= 25 && sessionFeats.record("gridOfCrosses");
    persist();
    if (earned || earnedExtra) announceAchievements(game);
    update();
  }

  function undo() {
    finishCrossStroke();
    const previous = history.pop();
    if (!previous) return;
    report = null;
    ({ draft, crosses, attempt } = previous);
    const earned = sessionFeats.undone();
    persist();
    if (earned) announceAchievements(game);
    update();
  }

  function update() {
    const structure = inspectStructure(puzzle, draft);
    const focusColor = showBoardFocus(colors[activeTool] ? activeTool : null);
    for (const [photo, view] of views.entries()) {
      const stats = structure.photos[photo];
      view.counter.textContent = stats.ready ? copy.ready : `${stats.tokens}/${puzzle.colors.length} ${copy.tokenCount}`;
      view.counter.toggleAttribute("data-ready", stats.ready);
      for (const [index, axis] of view.rows.entries()) axis.toggleAttribute("data-busy", stats.rows[index] > 1);
      for (const [index, axis] of view.columns.entries()) axis.toggleAttribute("data-busy", stats.columns[index] > 1);
      paintBoard(puzzle, photo, view, draft[photo], {
        crosses: crosses[photo], focusColor, conflicts: report?.cells, portals,
      });
    }

    const solved = report?.kind === "success";
    const readyCount = structure.photos.filter(photo => photo.ready).length;
    readiness.textContent = `${readyCount}/${puzzle.clues.length} ${copy.readyCount}`;
    readiness.hidden = solved;
    const problem = structure.photos.find(photo => !photo.ready);
    const guidance = problem?.duplicates ? copy.duplicates : copy.structure;
    const readyText = puzzle.tracks || puzzle.anchors || puzzle.portals || puzzle.burns || puzzle.fragile || puzzle.jumps || puzzle.jumpTotal !== undefined || puzzle.links?.length || puzzle.collection?.cells?.length
      ? copy.readyClues
      : copy.readyMoves;
    feedback.textContent = report?.message ?? (structure.ready ? readyText : guidance);
    feedback.dataset.result = report?.kind ?? "";
    verifyButton.disabled = !structure.ready;
    verifyButton.hidden = solved;
    showVictory(game, solved);
    undoButton.disabled = history.length === 0;
  }

  undoButton.addEventListener("click", undo);
  function indicateCheckpoint(checkpoint) {
    restoreCheckpoint.disabled = !checkpoint;
    saveCheckpoint.toggleAttribute("data-saved", Boolean(checkpoint));
  }
  indicateCheckpoint(saved.checkpoint);
  saveCheckpoint.addEventListener("click", () => {
    finishCrossStroke();
    sessionFeats.changed();
    if (persist(false, { draft, crosses })) {
      indicateCheckpoint(true);
    }
  });
  restoreCheckpoint.addEventListener("click", () => {
    finishCrossStroke();
    const checkpoint = loadProgress(puzzle).checkpoint;
    if (!checkpoint) return;
    const sameDraft = draft.every((frame, photo) => frame.every((cell, index) =>
      cell.join() === checkpoint.draft[photo][index].join()));
    const sameCrosses = crosses.every((frame, photo) =>
      frame.length === checkpoint.crosses[photo].length && frame.every(index => checkpoint.crosses[photo].includes(index)));
    change(sameDraft ? draft : checkpoint.draft, sameCrosses ? crosses : checkpoint.crosses, false, "checkpointRestored");
  });
  window.addEventListener("storage", event => {
    if (event.key?.startsWith(`dotstep:${puzzle.id}:v1`)) indicateCheckpoint(loadProgress(puzzle).checkpoint);
  });
  game.querySelector("[data-reset]").addEventListener("click", () => {
    finishCrossStroke();
    if (hasDraftProgress(puzzle, { draft, crosses, order: saved.order })) {
      change(emptyDraft(puzzle), puzzle.clues.map(() => []), true);
    }
  });
  verifyButton.addEventListener("click", () => {
    finishCrossStroke();
    sessionFeats.changed();
    report = verify(puzzle, draft, language);
    if (report.kind === "success") {
      if (completed) sessionFeats.record("replayed");
      completed = true;
      solution = draft;
      if (draft.every((frame, photo) => frame.every((cell, index) => cell.length || crosses[photo].includes(index)))) {
        sessionFeats.record("meticulous");
      }
      persist(true);
      announceAchievements(game);
    } else if (report.kind === "error" && sessionFeats.failedCheck()) {
      persist();
      announceAchievements(game);
    }
    update();
    if (report.kind === "success") nextLink.focus({ preventScroll: true });
  });

  const heldEraseKeys = new Set();
  document.addEventListener("keyup", event => heldEraseKeys.delete(event.code || event.key));
  window.addEventListener("blur", () => { heldEraseKeys.clear(); finishCrossStroke(); });
  window.addEventListener("pagehide", () => { finishCrossStroke(); sessionFeats.leave(); });
  document.addEventListener("keydown", event => {
    if (event.defaultPrevented || rules.open || settings.open || achievementDialog.open || shareDialog.open || backupDialog.open) return;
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
    const digit = /^Digit([0-9])$/.exec(event.code)?.[1] ?? event.key;
    const color = /^[0-9]$/.test(digit) && puzzle.colors[tokenShortcuts.indexOf(digit)];
    if (!color) return;
    if (shortcutEnabled && heldEraseKeys.size) {
      event.preventDefault();
      if (!event.repeat) clearColor(color);
    } else {
      selectTool(color);
    }
  });

  for (const button of tools) button.setAttribute("aria-pressed", String(button.dataset.tool === activeTool));
  update();
  if (replay) persist();
  showGame(game);
  if (game.hasAttribute("data-controls-layout")) fitPaletteUnderBoards(palette, choices);
}

function playChronology(game, puzzle, saved, replay) {
  const shots = game.querySelector("[data-shots]");
  const undoButton = game.querySelector("[data-undo]");
  const verifyButton = game.querySelector("[data-verify]");
  const nextLink = game.querySelector("[data-next]");
  const feedback = game.querySelector("[data-feedback]");
  const storageNote = game.querySelector("[data-storage-note]");
  const initial = initialPhotoOrder(puzzle);
  const unreadable = saved.draft[puzzle.missingPhoto]?.map(() => []);
  let order = replay ? initial : saved.order;
  let attempt = openAttempt(puzzle, saved, replay);
  const sessionFeats = trackPlayFeats(saved.feats);
  window.addEventListener("pagehide", sessionFeats.leave);
  let { completed, solutionOrder } = saved;
  const savedResult = completed ? verifyOrder(puzzle, order, language) : null;
  let report = savedResult?.kind === "success" ? savedResult : null;
  const history = [];
  game.querySelector("[data-readiness]").hidden = true;

  const clues = game.querySelector("[data-sequence-clues]");
  if (clues) {
    for (const color of puzzle.colors) {
      const item = make("li", "tool sequence-clue");
      if (!appendTokenClues(puzzle, color, item).length) continue;
      const label = make("span", "tool-header");
      label.append(token(color), make("span", "tool-name", colors[color]));
      item.prepend(label);
      clues.append(item);
    }
  }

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

  function persist(solved = false) {
    storageNote.hidden = saveProgress(puzzle, {
      ...saved, order, completed, solutionOrder, restarted: attempt.restarted,
      feats: { ...sessionFeats.earned, ...(solved ? attempt : {}) },
      verified: solved,
    });
  }

  function update() {
    const solved = report?.kind === "success";
    const conflicts = (report?.cells ?? []).map(([position, cell]) => [order[position], cell]);
    for (const [position, photo] of order.entries()) {
      const view = views[photo];
      view.counter.textContent = copy.sequence.position(position + 1, order.length);
      view.buttons[0].disabled = position === 0;
      view.buttons[1].disabled = position === order.length - 1;
      const frame = !solved && photo === puzzle.missingPhoto ? unreadable : saved.draft[photo];
      paintBoard(puzzle, photo, view, frame, { conflicts });
    }
    shots.append(...order.map(photo => views[photo].shot));
    feedback.textContent = solved ? copy.sequence.success : report?.message ?? "";
    feedback.dataset.result = report?.kind ?? "";
    verifyButton.disabled = false;
    verifyButton.hidden = solved;
    showVictory(game, solved);
    undoButton.disabled = history.length === 0;
  }

  function change(next, restarting = false) {
    if (next.every((photo, index) => photo === order[index])) return;
    history.push({ order, attempt });
    if (restarting) attempt = { restarted: true, resumed: false };
    sessionFeats.changed();
    order = next;
    report = null;
    persist();
    update();
  }

  undoButton.addEventListener("click", () => {
    if (!history.length) return;
    ({ order, attempt } = history.pop());
    report = null;
    const earned = sessionFeats.undone();
    persist();
    if (earned) announceAchievements(game);
    update();
  });
  game.querySelector("[data-reset]").addEventListener("click", () => change(initial, true));
  verifyButton.addEventListener("click", () => {
    sessionFeats.changed();
    report = verifyOrder(puzzle, order, language);
    if (report.kind === "success") {
      if (completed) sessionFeats.record("replayed");
      completed = true;
      solutionOrder = order;
      persist(true);
      announceAchievements(game);
    } else if (report.kind === "error" && sessionFeats.failedCheck()) {
      persist();
      announceAchievements(game);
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
  const date = game.dataset.dailyDate;
  if (date && date > dailyDate()) {
    const locked = game.querySelector("[data-daily-locked]");
    locked.hidden = false;
    game.querySelector("[data-loading]").hidden = true;
    const stop = watchDailyDate(today => {
      if (date > today) return;
      stop();
      locked.hidden = true;
      openGame(game);
    });
    return;
  }
  const puzzle = date ? dailyPuzzlesByDate.get(date) : puzzles.find(level => level.id === game.dataset.game);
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
        saveProgress(puzzle, { ...saved, checkpoint: undefined, solution });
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
const visibleProgressKeys = new Set([...puzzles, ...dailyPuzzlesByDate.values()].map(puzzle => levelStorageKey(puzzle, openedGeneration)));
let refreshDailyCard;

function refreshProgress() {
  if (home) {
    startHome(home);
    refreshDailyCard();
  }
  if (game) location.reload();
}

bindProgressReset(refreshProgress);
window.addEventListener("storage", event => {
  if (event.key === progressResetKey || event.key === null) location.reload();
  else if (visibleProgressKeys.has(event.key)) {
    if (home) startHome(home);
    else if (achievementDialog.open || shareDialog.open) syncAchievements();
  }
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
  if (openedGeneration !== progressGeneration()) {
    location.reload();
    return;
  }
  if (home) startHome(home);
});
if (!followLanguagePreference()) {
  if (home) {
    bindIntroDemo(home);
    bindWorldDisclosures(home);
    refreshDailyCard = bindDailyCard(home.querySelector(".daily-card"), copy, language);
    for (const filter of home.querySelectorAll("[data-world-filter]")) {
      filter.addEventListener("click", () => {
        worldFilter = filter.dataset.worldFilter;
        startHome(home);
      });
    }
    for (const filter of home.querySelectorAll("[data-progress-filter]")) {
      filter.addEventListener("click", () => {
        progressFilter = filter.dataset.progressFilter;
        startHome(home);
      });
    }
    startHome(home);
  }
  if (game) {
    bindMechanics(game);
    syncAchievements();
    openGame(game);
  }
  backupControls.resume();
}
