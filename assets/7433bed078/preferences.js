import { preferenceStorageKey, progressGeneration } from "./engine.js";

const choices = {
  language: ["fr", "en"],
  hand: ["right", "left"],
  "token-display": ["shapes", "mixed", "letters"],
  "clue-style": ["ribbon", "black", "gray", "gold"],
  "colored-ribbon": ["false", "true"],
  "clear-color-shortcut": ["false", "true"],
  "highlight-tokens": ["false", "true"],
  trajectory: ["false", "true"],
};

export const settingKey = name => `dotstep:${name}-preference:v1`;

function everydayPreferences(generation) {
  const values = localStorage.getItem(preferenceStorageKey(generation));
  return values === null ? null : JSON.parse(values);
}

export function getSetting(name) {
  try {
    const values = everydayPreferences(progressGeneration());
    return (values ? values[name] : localStorage.getItem(settingKey(name))) ?? null;
  } catch {
    return null;
  }
}

export function storeSetting(name, value) {
  try {
    const generation = progressGeneration();
    const settings = everydayPreferences(generation);
    if (settings) localStorage.setItem(preferenceStorageKey(generation), JSON.stringify({ ...settings, [name]: value }));
    else localStorage.setItem(settingKey(name), value);
  } catch {
    // Keep the current view usable when storage is unavailable.
  }
}

export function normalizePreferences(settings, language = "fr") {
  return Object.fromEntries(Object.entries(choices).map(([name, values]) => [
    name, values.includes(settings?.[name]) ? settings[name] : name === "language" && language === "en" ? "en" : values[0],
  ]));
}

export function readPreferences(language, generation) {
  const preferences = everydayPreferences(generation)
    ?? Object.fromEntries(Object.keys(choices).map(name => [name, localStorage.getItem(settingKey(name))]));
  return normalizePreferences(preferences, language);
}
