import { eligibleAchievements } from "./achievements.js";
import { puzzles } from "./campaign.js";
import { dailyPuzzlesByDate } from "./daily-levels.js";
import { dailyStats, firstSolveDate, isCalendarDate } from "./daily.js";
import {
  achievementStorageKey, boardDimensions, dailyStorageKey, discardGeneration, emptyDraft, hasDraftProgress,
  hasOngoingDraft, importPredecessor, importUndoKey, initialPhotoOrder, levelStorageKey, loadProgress, newProgressGeneration,
  preferenceStorageKey, progressFeats, progressGeneration, progressResetKey, readDailyHistory, restoreDraft, verify, verifyOrder,
} from "./engine.js";
import { normalizePreferences, readPreferences } from "./preferences.js";

export const maxBackupSize = 5 * 1024 * 1024;
const prefix = "DOTSTEP1.";
const byId = new Map(puzzles.map(puzzle => [puzzle.id, puzzle]));

function invalidBackup() {
  throw new Error("Invalid DotStep backup");
}

function record(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function activeRecord(puzzle, level) {
  return level.completed || level.restarted || level.checkpoint || hasDraftProgress(puzzle, level)
    || Object.values(level.feats).some(Boolean);
}

function exportLevel(puzzle, level) {
  const { completed, draft, crosses, order, restarted, checkpoint, feats, firstSolvedOn } = level;
  const solution = level.solution && restoreDraft(puzzle, level.solution);
  return {
    completed, draft, crosses, order, restarted,
    ...(solution && verify(puzzle, solution).kind === "success" ? { solution } : {}),
    ...(level.solutionOrder && verifyOrder(puzzle, level.solutionOrder).kind === "success"
      ? { solutionOrder: level.solutionOrder } : {}),
    ...(checkpoint ? { checkpoint } : {}),
    ...(firstSolvedOn ? { firstSolvedOn } : {}),
    feats: Object.fromEntries(Object.entries(feats).filter(([, earned]) => earned)),
  };
}

function snapshotLevels(generation) {
  return Object.fromEntries(puzzles.flatMap(puzzle => {
    const level = loadProgress(puzzle, generation);
    return activeRecord(puzzle, level) ? [[puzzle.id, exportLevel(puzzle, level)]] : [];
  }));
}

function dailySnapshot(history) {
  const { current, best, through } = dailyStats(history);
  return { history, streaks: { current, best, through } };
}

function checkedDaily(raw) {
  if (raw == null) return dailySnapshot({});
  if (!record(raw) || !record(raw.history)) invalidBackup();
  const history = Object.fromEntries(Object.entries(raw.history).map(([date, entry]) => {
    if (!isCalendarDate(date) || !record(entry) || typeof entry.completed !== "boolean") invalidBackup();
    const firstSolvedOn = firstSolveDate(date, entry);
    if (entry.firstSolvedOn != null && !firstSolvedOn) invalidBackup();
    const puzzle = dailyPuzzlesByDate.get(date);
    if (!puzzle) return [date, entry];
    // Older backups may contain an undated completion without a game state.
    const level = entry.draft === undefined ? {
      completed: entry.completed,
      draft: emptyDraft(puzzle),
      crosses: puzzle.clues.map(() => []),
      order: initialPhotoOrder(puzzle),
      restarted: false,
      feats: progressFeats(),
    } : checkedLevel(puzzle, entry);
    return [date, { ...level, ...(firstSolvedOn ? { firstSolvedOn } : {}) }];
  }));
  return dailySnapshot(history);
}

function readDaily(generation) {
  const history = readDailyHistory(generation);
  for (const [date, puzzle] of dailyPuzzlesByDate) {
    if (!history[date]) continue;
    const level = loadProgress(puzzle, generation);
    if (activeRecord(puzzle, level)) history[date] = exportLevel(puzzle, level);
    else delete history[date];
  }
  return dailySnapshot(history);
}

function mergeDaily(local, incoming) {
  const history = { ...local.history };
  for (const [date, entry] of Object.entries(incoming.history)) {
    const existing = history[date];
    if (!existing) {
      history[date] = entry;
      continue;
    }
    const puzzle = dailyPuzzlesByDate.get(date);
    const mixed = puzzle ? combineLevel(puzzle, existing, entry) : {
      ...entry, ...existing, feats: { ...entry.feats, ...existing.feats, ...progressFeats(existing.feats, entry.feats) },
    };
    const [firstSolvedOn] = [firstSolveDate(date, existing), firstSolveDate(date, entry)].filter(Boolean).sort();
    history[date] = { ...mixed, completed: existing.completed || entry.completed, firstSolvedOn };
  }
  return dailySnapshot(history);
}

export function createBackup(language) {
  const generation = progressGeneration();
  const settings = readPreferences(language, generation);
  const levels = snapshotLevels(generation);
  const daily = readDaily(generation);
  const achievements = eligibleAchievements(new Map(Object.entries(levels)), undefined, daily.history).map(badge => badge.id);
  return {
    format: "dotstep",
    version: 1,
    exportedAt: new Date().toISOString(),
    levels,
    achievements,
    settings,
    daily,
  };
}

function checkedDraft(puzzle, draft) {
  const { columns, rows } = boardDimensions(puzzle);
  if (!Array.isArray(draft) || draft.length !== puzzle.clues.length) invalidBackup();
  return draft.map((frame, photo) => {
    if (!Array.isArray(frame) || frame.length !== rows * columns) invalidBackup();
    return frame.map((cell, index) => {
      const given = puzzle.clues[photo][index];
      if (!Array.isArray(cell) || cell.length > puzzle.colors.length || new Set(cell).size !== cell.length
        || cell.some(color => !puzzle.colors.includes(color)) || (given && (cell.length !== 1 || cell[0] !== given))) invalidBackup();
      return cell;
    });
  });
}

function checkedCrosses(draft, allMarks) {
  if (!Array.isArray(allMarks) || allMarks.length !== draft.length) invalidBackup();
  return allMarks.map((marks, photo) => {
    if (!Array.isArray(marks) || marks.length > draft[photo].length
      || marks.some(index => !Number.isInteger(index) || draft[photo][index]?.length !== 0)) invalidBackup();
    return [...new Set(marks)];
  });
}

function extendSavedLevel(puzzle, raw, previousPhotoCount) {
  const previous = checkedLevel({
    ...puzzle,
    previousPhotoCount: undefined,
    clues: puzzle.clues.slice(0, previousPhotoCount),
    occupied: puzzle.occupied?.slice(0, previousPhotoCount),
  }, raw);
  const addedPhotos = initialPhotoOrder(puzzle).slice(previousPhotoCount);
  const extend = ({ draft, crosses }) => ({
    draft: restoreDraft(puzzle, draft),
    crosses: [...crosses, ...addedPhotos.map(() => [])],
  });
  return {
    ...previous,
    ...extend(previous),
    order: [...previous.order, ...addedPhotos],
    checkpoint: previous.checkpoint && extend(previous.checkpoint),
    // Keep completion credit. The previous solution only covers the original photos.
    solution: undefined,
    solutionOrder: undefined,
  };
}

function checkedLevel(puzzle, raw) {
  const { previousPhotoCount } = puzzle;
  if (previousPhotoCount && raw?.draft?.length === previousPhotoCount) {
    return extendSavedLevel(puzzle, raw, previousPhotoCount);
  }
  if (!record(raw) || typeof raw.completed !== "boolean" || typeof raw.restarted !== "boolean"
    || !record(raw.feats) || !Array.isArray(raw.order) || raw.order.length !== puzzle.clues.length
    || new Set(raw.order).size !== raw.order.length
    || raw.order.some(index => !Number.isInteger(index) || index < 0 || index >= raw.order.length)) invalidBackup();
  const draft = checkedDraft(puzzle, raw.draft);
  const crosses = checkedCrosses(draft, raw.crosses);
  const solution = raw.solution == null ? undefined : checkedDraft(puzzle, raw.solution);
  if (solution && verify(puzzle, solution).kind !== "success") invalidBackup();
  const solutionOrder = raw.solutionOrder ?? undefined;
  if (solutionOrder !== undefined && verifyOrder(puzzle, solutionOrder).kind !== "success") invalidBackup();
  let checkpoint;
  if (raw.checkpoint != null) {
    if (!record(raw.checkpoint)) invalidBackup();
    const savedDraft = checkedDraft(puzzle, raw.checkpoint.draft);
    checkpoint = { draft: savedDraft, crosses: checkedCrosses(savedDraft, raw.checkpoint.crosses) };
  }
  return {
    completed: raw.completed, draft, crosses, order: raw.order, solution, solutionOrder,
    restarted: raw.restarted, feats: progressFeats(raw.feats), checkpoint,
  };
}

export function encodeBackupCode(backup) {
  const bytes = new TextEncoder().encode(JSON.stringify(backup));
  let binary = "";
  for (let offset = 0; offset < bytes.length; offset += 16384) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 16384));
  }
  return prefix + btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}

export function parseBackup(value) {
  const input = value.trim();
  let json = input;
  if (input.startsWith(prefix)) {
    const code = input.slice(prefix.length).replace(/\s/g, "");
    if (code.length > Math.ceil(maxBackupSize * 4 / 3) || !/^[a-zA-Z0-9_-]+$/.test(code)) invalidBackup();
    const binary = atob(code.replaceAll("-", "+").replaceAll("_", "/"));
    json = new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(binary, char => char.charCodeAt(0)));
  }
  if (json.length > maxBackupSize) invalidBackup();
  const data = JSON.parse(json);
  if (!record(data) || data.format !== "dotstep" || data.version !== 1 || !record(data.levels)
    || !record(data.settings) || !Array.isArray(data.achievements)) invalidBackup();
  const levels = Object.fromEntries(Object.entries(data.levels).map(([id, entry]) => {
    const puzzle = byId.get(id);
    if (!puzzle) invalidBackup();
    return [id, checkedLevel(puzzle, entry)];
  }));
  return {
    levels,
    settings: normalizePreferences(data.settings),
    daily: checkedDaily(data.daily),
  };
}

export function backupSummary(backup) {
  let solved = 0;
  let started = 0;
  let checkpoints = 0;
  for (const [id, level] of Object.entries(backup.levels)) {
    if (level.completed) solved++;
    if (hasOngoingDraft(byId.get(id), level)) started++;
    if (level.checkpoint) checkpoints++;
  }
  for (const [date, level] of Object.entries(backup.daily.history)) {
    const puzzle = dailyPuzzlesByDate.get(date);
    if (puzzle && hasOngoingDraft(puzzle, level)) started++;
    if (level.checkpoint) checkpoints++;
  }
  return { solved, started, checkpoints, dailySolved: dailyStats(backup.daily.history).total };
}

function combineLevel(puzzle, existing, remote) {
  const chosen = !hasOngoingDraft(puzzle, existing) && hasOngoingDraft(puzzle, remote) ? remote : existing;
  const completion = existing.completed ? existing : remote;
  const completed = existing.completed || remote.completed;
  const solution = existing.solution ?? remote.solution
    ?? (completed && puzzle.mode !== "chronology"
      && verify(puzzle, completion.draft).kind === "success" ? completion.draft : undefined);
  const solutionOrder = existing.solutionOrder ?? remote.solutionOrder
    ?? (completed && puzzle.mode === "chronology"
      && verifyOrder(puzzle, completion.order).kind === "success" ? completion.order : undefined);
  return {
    ...chosen,
    completed,
    solution,
    solutionOrder,
    feats: progressFeats(existing.feats, remote.feats),
    checkpoint: existing.checkpoint ?? remote.checkpoint,
  };
}

function combineLevels(local, incoming) {
  const levels = { ...local };
  for (const [id, remote] of Object.entries(incoming)) {
    levels[id] = local[id] ? combineLevel(byId.get(id), local[id], remote) : remote;
  }
  return levels;
}

function installSnapshot(previous, snapshot, undo) {
  const next = newProgressGeneration();
  const older = importPredecessor(previous);
  try {
    for (const [id, level] of Object.entries(snapshot.levels)) {
      localStorage.setItem(levelStorageKey(byId.get(id), next), JSON.stringify(level));
    }
    // Rebuild badges from solved levels and recorded feats using the current catalogue.
    const earned = eligibleAchievements(new Map(Object.entries(snapshot.levels)), undefined, snapshot.daily.history).map(badge => badge.id);
    localStorage.setItem(achievementStorageKey(next), JSON.stringify(earned));
    localStorage.setItem(preferenceStorageKey(next), JSON.stringify(snapshot.settings));
    localStorage.setItem(dailyStorageKey(next), JSON.stringify(snapshot.daily));
    if (undo) localStorage.setItem(importUndoKey(next), JSON.stringify(undo));
    // Publish the new generation only after all of its records have been written.
    if (progressGeneration() !== previous) throw new Error("Progress generation changed");
    localStorage.setItem(progressResetKey, next);
  } catch (error) {
    discardGeneration(puzzles, next);
    throw error;
  }
  if (!undo) discardGeneration(puzzles, previous);
  if (older) discardGeneration(puzzles, older.generation);
}

export function importBackup(incoming, mode, language) {
  const generation = progressGeneration();
  const settings = readPreferences(language, generation);
  const snapshot = mode === "replace" ? incoming : {
    levels: combineLevels(snapshotLevels(generation), incoming.levels),
    settings,
    daily: mergeDaily(readDaily(generation), incoming.daily),
  };
  installSnapshot(generation, snapshot, { generation, settings });
}

export function undoBackupImport() {
  const generation = progressGeneration();
  const previous = importPredecessor(generation);
  if (!previous) return false;
  installSnapshot(generation, {
    levels: snapshotLevels(previous.generation),
    settings: normalizePreferences(previous.settings),
    daily: readDaily(previous.generation),
  });
  return true;
}
