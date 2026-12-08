import { eligibleAchievements } from "./achievements.js";
import { puzzles } from "./campaign.js";
import {
  achievementStorageKey, boardDimensions, dailyStorageKey, discardGeneration, hasDraftProgress,
  hasOngoingDraft, importPredecessor, importUndoKey, levelStorageKey, loadProgress, newProgressGeneration,
  preferenceStorageKey, progressFeats, progressGeneration, progressResetKey, restoreDraft, verify, verifyOrder,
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
  const { completed, draft, crosses, order, restarted, checkpoint, feats } = level;
  const solution = level.solution && restoreDraft(puzzle, level.solution);
  return {
    completed, draft, crosses, order, restarted,
    ...(solution && verify(puzzle, solution).kind === "success" ? { solution } : {}),
    ...(level.solutionOrder && verifyOrder(puzzle, level.solutionOrder).kind === "success"
      ? { solutionOrder: level.solutionOrder } : {}),
    ...(checkpoint ? { checkpoint } : {}),
    feats: Object.fromEntries(Object.entries(feats).filter(([, earned]) => earned)),
  };
}

function snapshotLevels(generation) {
  return Object.fromEntries(puzzles.flatMap(puzzle => {
    const level = loadProgress(puzzle, generation);
    return activeRecord(puzzle, level) ? [[puzzle.id, exportLevel(puzzle, level)]] : [];
  }));
}

function validDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) && date.toISOString().startsWith(value + "T");
}

function streakCount(value) {
  return Number.isSafeInteger(value) && value >= 0 ? value : 0;
}

// A calendar date identifies a daily challenge. Streaks are measured through the latest
// completed date, so the calendar can later decide when a streak expires in local time.
function dailyProgress(raw) {
  if (!raw) return { history: {}, streaks: { current: 0, best: 0, through: null } };
  if (!record(raw) || !record(raw.history) || !record(raw.streaks)) invalidBackup();
  const dates = Object.entries(raw.history);
  if (dates.some(([date, entry]) => !validDate(date) || !record(entry) || typeof entry.completed !== "boolean")) invalidBackup();
  const saved = raw.streaks;
  return {
    history: Object.fromEntries(dates),
    streaks: {
      current: streakCount(saved.current),
      best: Math.max(streakCount(saved.best), streakCount(saved.current)),
      through: validDate(saved.through) ? saved.through : null,
    },
  };
}

function readDaily(generation) {
  return dailyProgress(JSON.parse(localStorage.getItem(dailyStorageKey(generation))));
}

function mergeDaily(local, incoming) {
  const history = { ...local.history };
  for (const [date, entry] of Object.entries(incoming.history)) {
    const existing = history[date];
    if (!existing || (entry.completed && !existing.completed)) history[date] = { ...existing, ...entry };
    else history[date] = { ...entry, ...existing };
  }
  let best = Math.max(local.streaks.best, incoming.streaks.best);
  let current = 0;
  let previous = -Infinity;
  let through = null;
  const carried = [local.streaks, incoming.streaks];
  for (const date of Object.keys(history).filter(date => history[date].completed).sort()) {
    const timestamp = Date.parse(date);
    current = timestamp - previous === 86400000 ? current + 1 : 1;
    for (const streak of carried) if (streak.through === date) current = Math.max(current, streak.current);
    best = Math.max(best, current);
    previous = timestamp;
    through = date;
  }
  for (const streak of carried) {
    if (streak.through && (!through || streak.through >= through)) {
      current = streak.through === through ? Math.max(current, streak.current) : streak.current;
      through = streak.through;
    }
  }
  return { history, streaks: { current, best: Math.max(best, current), through } };
}

export function createBackup(language) {
  const generation = progressGeneration();
  const settings = readPreferences(language, generation);
  const levels = snapshotLevels(generation);
  const achievements = eligibleAchievements(new Map(Object.entries(levels))).map(badge => badge.id);
  return {
    format: "dotstep",
    version: 1,
    exportedAt: new Date().toISOString(),
    levels,
    achievements,
    settings,
    daily: readDaily(generation),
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

function checkedLevel(puzzle, raw) {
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
    daily: dailyProgress(data.daily),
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
  return { solved, started, checkpoints };
}

function combineLevels(local, incoming) {
  const levels = { ...local };
  for (const [id, remote] of Object.entries(incoming)) {
    const existing = local[id];
    if (!existing) {
      levels[id] = remote;
      continue;
    }
    const puzzle = byId.get(id);
    const chosen = !hasOngoingDraft(puzzle, existing) && hasOngoingDraft(puzzle, remote) ? remote : existing;
    const completionDraft = existing.completed ? existing.draft : remote.draft;
    const solution = existing.solution ?? remote.solution
      ?? ((existing.completed || remote.completed) && puzzle.mode !== "chronology"
        && verify(puzzle, completionDraft).kind === "success" ? completionDraft : undefined);
    const completionOrder = existing.completed ? existing.order : remote.order;
    const solutionOrder = existing.solutionOrder ?? remote.solutionOrder
      ?? ((existing.completed || remote.completed) && puzzle.mode === "chronology"
        && verifyOrder(puzzle, completionOrder).kind === "success" ? completionOrder : undefined);
    levels[id] = {
      ...chosen,
      completed: existing.completed || remote.completed,
      solution,
      solutionOrder,
      feats: progressFeats(existing.feats, remote.feats),
      checkpoint: existing.checkpoint ?? remote.checkpoint,
    };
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
    const earned = eligibleAchievements(new Map(Object.entries(snapshot.levels))).map(badge => badge.id);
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
