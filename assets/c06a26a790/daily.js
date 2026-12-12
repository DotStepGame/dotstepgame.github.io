export const dailyTimeZone = "Europe/Paris";

const dayMilliseconds = 86_400_000;
const dailyClock = new Intl.DateTimeFormat("en-CA", {
  timeZone: dailyTimeZone,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const hourClock = new Intl.DateTimeFormat("en-GB", {
  timeZone: dailyTimeZone,
  hour: "2-digit",
  hourCycle: "h23",
});

export function dailyDate(now = Date.now()) {
  const { year, month, day } = Object.fromEntries(dailyClock.formatToParts(now).map(({ type, value }) => [type, value]));
  return `${year}-${month}-${day}`;
}

export function dailyHour(now) {
  return Number(hourClock.format(now));
}

export function isCalendarDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function formatDailyDate(date, locale, options) {
  return new Intl.DateTimeFormat(locale, { ...options, timeZone: "UTC" }).format(new Date(date));
}

export function firstSolveDate(date, entry) {
  const solvedOn = entry?.firstSolvedOn;
  return entry?.completed && isCalendarDate(solvedOn) && solvedOn >= date ? solvedOn : null;
}

export function dailyStats(history, today = dailyDate()) {
  let total = 0;
  let current = 0;
  let best = 0;
  let weekend = false;
  let christmas = false;
  let newYearsEve = false;
  let newYearsDay = false;
  let crossedYear = false;
  let late = false;
  let earlyBird = false;
  let nightOwl = false;
  let through = null;
  let run = [];
  const bestDates = new Set();
  function finishRun() {
    if (run.length > best) {
      best = run.length;
      bestDates.clear();
    }
    if (run.length === best) for (const date of run) bestDates.add(date);
  }
  for (const date of Object.keys(history).sort()) {
    const entry = history[date];
    if (!isCalendarDate(date) || date > today || !entry?.completed) continue;
    const first = firstSolveDate(date, entry);
    if (first && first > today) continue;
    total++;
    late ||= first !== null && first > date;
    earlyBird ||= entry.feats?.dailyMorning === true;
    nightOwl ||= entry.feats?.dailyNight === true;
    if (first !== date) continue;
    const weekday = new Date(date).getUTCDay();
    weekend ||= weekday === 0 || weekday === 6;
    christmas ||= date.endsWith("-12-25");
    newYearsEve ||= date.endsWith("-12-31");
    const januaryFirst = date.endsWith("-01-01");
    newYearsDay ||= januaryFirst;
    const consecutive = through !== null && Date.parse(date) - Date.parse(through) === dayMilliseconds;
    crossedYear ||= januaryFirst && consecutive;
    if (through && !consecutive) {
      finishRun();
      run = [];
    }
    run.push(date);
    through = date;
  }
  finishRun();
  if (through && Date.parse(today) - Date.parse(through) <= dayMilliseconds) current = run.length;
  return { total, current, best, bestDates, through, weekend, christmas, newYearsEve, newYearsDay, crossedYear, late, earlyBird, nightOwl };
}

export function watchDailyDate(onChange) {
  let date = dailyDate();
  const refresh = () => {
    const now = dailyDate();
    if (date === now) return;
    date = now;
    onChange(now);
  };
  const interval = window.setInterval(refresh, 15000);
  window.addEventListener("pageshow", refresh);
  document.addEventListener("visibilitychange", refresh);
  return () => {
    window.clearInterval(interval);
    window.removeEventListener("pageshow", refresh);
    document.removeEventListener("visibilitychange", refresh);
  };
}
