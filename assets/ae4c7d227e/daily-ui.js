import { puzzlePath } from "./campaign.js";
import { dailyPuzzlesByDate } from "./daily-levels.js";
import { dailyDate, dailyStats, firstSolveDate, formatDailyDate, isCalendarDate, watchDailyDate } from "./daily.js";
import { dailyStorageKey, hasOngoingDraft, levelStorageKey, loadProgress, progressGeneration, readDailyHistory } from "./engine.js";
import { iconMarkup } from "./icons.js";

const dayIcons = {
  record: "flame", onTime: "check", late: "restore",
  unsolved: "dash", today: "playCircle", upcoming: "calendar",
};

function monthOffset(month, offset) {
  const date = new Date(month + "-01");
  date.setUTCMonth(date.getUTCMonth() + offset);
  return date.toISOString().slice(0, 7);
}

function solvedTodayOrEarlier(entry, date, today) {
  const first = firstSolveDate(date, entry);
  return entry?.completed === true && (!first || first <= today);
}

export function bindDailyCard(card, copy, language) {
  const daily = copy.daily;
  const scheduled = [...dailyPuzzlesByDate.keys()].sort();
  const front = card.querySelector("[data-daily-front]");
  const archive = card.querySelector("[data-daily-calendar]");
  const reveal = card.querySelector("[data-open-calendar]");
  const close = card.querySelector("[data-close-calendar]");
  const prev = card.querySelector("[data-calendar-prev]");
  const next = card.querySelector("[data-calendar-next]");
  const days = card.querySelector("[data-calendar-days]");
  const dateLabel = card.querySelector("[data-daily-today]");
  const level = card.querySelector("[data-daily-game]");
  const action = card.querySelector("[data-daily-play]");
  let today;
  let month;
  let history;
  let stats;

  function bounds() {
    const knownDates = [...scheduled, today, ...Object.keys(history).filter(date => isCalendarDate(date) && date <= today)].sort();
    return [knownDates[0].slice(0, 7), knownDates.at(-1).slice(0, 7)];
  }

  function drawToday() {
    const puzzle = dailyPuzzlesByDate.get(today);
    dateLabel.dateTime = today;
    dateLabel.textContent = formatDailyDate(today, language, { day: "numeric", month: "long" });
    const solved = Boolean(puzzle && solvedTodayOrEarlier(history[today], today, today));
    card.toggleAttribute("data-complete", solved);
    card.querySelector(".daily-front .daily-symbol").innerHTML = iconMarkup(solved ? "calendarCheck" : "calendar");
    if (!puzzle) {
      if (document.activeElement === action) reveal.focus({ preventScroll: true });
      action.hidden = true;
      const empty = document.createElement("p");
      empty.className = "daily-empty";
      empty.textContent = daily.empty;
      level.replaceChildren(empty);
    } else {
      const template = card.querySelector(`[data-daily-puzzle="${today}"]`);
      level.replaceChildren(template.content.cloneNode(true));
      const ongoing = hasOngoingDraft(puzzle, loadProgress(puzzle));
      action.querySelector("span").textContent = ongoing ? copy.resume : solved ? copy.replay : copy.play;
      action.href = `./${puzzlePath(puzzle)}${solved && !ongoing ? "?rejouer" : ""}`;
      action.hidden = false;
    }
    for (const [key, value] of Object.entries({ current: daily.days(stats.current), best: daily.days(stats.best), total: stats.total })) {
      card.querySelector(`[data-daily-stat="${key}"]`).textContent = value;
    }
  }

  function drawCalendar() {
    const [first, last] = bounds();
    const firstOfMonth = month + "-01";
    const firstWeekday = (new Date(firstOfMonth).getUTCDay() + 6) % 7;
    const count = new Date(Date.parse(monthOffset(month, 1) + "-01") - 86400000).getUTCDate();
    const focusedDay = document.activeElement?.dataset.day;
    card.querySelector("[data-calendar-month]").textContent = formatDailyDate(firstOfMonth, language, { month: "long", year: "numeric" });
    prev.disabled = month <= first;
    next.disabled = month >= last;
    const fragment = document.createDocumentFragment();
    for (let index = 0; index < 7; index++) {
      const weekday = document.createElement("span");
      weekday.className = "calendar-weekday";
      weekday.setAttribute("aria-hidden", "true");
      // 4 January 2027 was a Monday.
      weekday.textContent = formatDailyDate(`2027-01-${String(4 + index).padStart(2, "0")}`, language, { weekday: "short" });
      fragment.append(weekday);
    }
    for (let index = 0; index < firstWeekday; index++) fragment.append(document.createElement("span"));

    for (let day = 1; day <= count; day++) {
      const date = `${month}-${String(day).padStart(2, "0")}`;
      const puzzle = dailyPuzzlesByDate.get(date);
      const playable = Boolean(puzzle && date <= today);
      const entry = history[date];
      const solved = date <= today && solvedTodayOrEarlier(entry, date, today);
      const firstSolve = firstSolveDate(date, entry);
      let state = "unavailable";
      if (stats.bestDates.has(date)) state = "record";
      else if (solved) state = firstSolve === date ? "onTime" : "late";
      else if (playable) state = date === today ? "today" : "unsolved";
      else if (puzzle && date > today) state = "upcoming";

      const cell = document.createElement(playable ? "a" : "span");
      cell.className = "calendar-day";
      cell.dataset.day = date;
      cell.dataset.dayState = state;
      const label = `${formatDailyDate(date, language, { dateStyle: "full" })} · ${daily.states[state]}`;
      cell.title = label;
      if (date === today) cell.setAttribute("aria-current", "date");
      if (playable) {
        cell.setAttribute("aria-label", label);
        const draft = solved && hasOngoingDraft(puzzle, loadProgress(puzzle));
        cell.href = `./${puzzlePath(puzzle)}${solved && !draft ? "?solution" : ""}`;
      } else {
        cell.setAttribute("role", "img");
        cell.setAttribute("aria-label", label);
      }
      const number = document.createElement("span");
      number.textContent = day;
      cell.append(number);
      if (dayIcons[state]) cell.insertAdjacentHTML("beforeend", iconMarkup(dayIcons[state]));
      fragment.append(cell);
    }
    days.replaceChildren(fragment);
    if (focusedDay) days.querySelector(`[data-day="${focusedDay}"]`)?.focus({ preventScroll: true });
  }

  function refresh() {
    const newDate = dailyDate();
    if (!month || month === today?.slice(0, 7)) month = newDate.slice(0, 7);
    today = newDate;
    history = readDailyHistory();
    stats = dailyStats(history, today);
    drawToday();
    if (!archive.hidden) drawCalendar();
  }

  function turn(show, focus = true) {
    front.hidden = show;
    archive.hidden = !show;
    card.toggleAttribute("data-calendar-open", show);
    card.setAttribute("data-turned", "");
    reveal.setAttribute("aria-expanded", String(show));
    if (show) drawCalendar();
    if (focus) {
      if (card.getBoundingClientRect().top < 0) card.scrollIntoView();
      (show ? close : reveal).focus({ preventScroll: true });
    }
  }

  function fromArchiveLink() {
    if (location.hash !== "#calendrier-defis") return;
    const date = new URLSearchParams(location.search).get("defi");
    if (!dailyPuzzlesByDate.has(date)) return;
    month = date.slice(0, 7);
    turn(true, false);
  }

  reveal.addEventListener("click", () => turn(true));
  close.addEventListener("click", () => turn(false));
  for (const [button, step] of [[prev, -1], [next, 1]]) {
    button.addEventListener("click", () => {
      month = monthOffset(month, step);
      drawCalendar();
      if (button.disabled) (step < 0 ? next : prev).focus();
    });
  }
  window.addEventListener("hashchange", fromArchiveLink);
  window.addEventListener("storage", event => {
    const generation = progressGeneration();
    if (event.key === dailyStorageKey(generation) || scheduled.some(date =>
      event.key === levelStorageKey(dailyPuzzlesByDate.get(date), generation))) refresh();
  });
  window.addEventListener("pageshow", event => { if (event.persisted) refresh(); });
  watchDailyDate(refresh);
  refresh();
  fromArchiveLink();
  return refresh;
}
