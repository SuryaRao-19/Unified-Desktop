import { validNotes } from "./desk.js";
import { validStudio } from "./routines.js";
import { validProjects, validTargets } from "./projects.js";
import { validWealth, validExtras } from "./wealth.js";
import { palettes } from "./appearance.js";
import { validAllocations } from "./allocations.js";
import { validHabit } from "./habits.js";
import { validWeek } from "./week.js";
import { validBill } from "./bills.js";
import { mediaFields, validViewing } from "./library.js";
import { newWorkspace, taskCheck, validWorkspace } from "./work.js";
export const pad = (n) => String(n).padStart(2, "0");
export const key = (d) =>
  [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join("-");
export const date = (s) => new Date(s + "T12:00:00");
export const add = (d, n) =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12);
export const monday = (d) => add(d, -((d.getDay() + 6) % 7));
export const days = (start, n) =>
  Array.from({ length: n }, (_, i) => add(start, i));
export function month(d, n) {
  const last = new Date(d.getFullYear(), d.getMonth() + n + 1, 0);
  return new Date(
    last.getFullYear(),
    last.getMonth(),
    Math.min(last.getDate(), d.getDate()),
    12,
  );
}
export const fmt = (d, options) => d.toLocaleDateString("en-US", options);
export const time = (m) => pad(Math.floor(m / 60)) + ":" + pad(m % 60);
export const minutes = (s) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3));
export const clock = (m) =>
  (Math.floor(m / 60) % 12 || 12) +
  (m % 60 ? ":" + pad(m % 60) : "") +
  (m >= 720 ? " PM" : " AM");
export const types = ["Personal", "Work", "Class", "Exam", "Deadline", "Event"];
export const repeats = [
  "Never",
  "Daily",
  "Weekdays",
  "Weekly",
  "Monthly",
  "Yearly",
  "Custom days",
];
export const prefs = {
  board: false,
  theme: "Light",
  accent: "Violet",
  collection: "Watched",
  classes: true,
};
export function occurs(e, d) {
  const k = key(d);
  if (k < e.date || (e.until && k > e.until) || e.skip?.includes(k))
    return false;
  if (k === e.date) return true;
  if (e.repeat === "Never") return false;
  const anchor = date(e.date),
    n = e.interval || 1;
  const ordinal = (v) =>
    Date.UTC(v.getFullYear(), v.getMonth(), v.getDate()) / 86400000;
  const distance = ordinal(d) - ordinal(anchor);
  const week = Math.floor((distance + ((anchor.getDay() + 6) % 7)) / 7);
  switch (e.repeat) {
    case "Daily":
      return distance % n === 0;
    case "Weekly":
      return distance % (7 * n) === 0;
    case "Weekdays":
      return week % n === 0 && d.getDay() > 0 && d.getDay() < 6;
    case "Custom days":
      return week % n === 0 && e.weekdays.includes(d.getDay());
    case "Monthly":
      return (
        d.getDate() === anchor.getDate() &&
        ((d.getFullYear() - anchor.getFullYear()) * 12 +
          d.getMonth() -
          anchor.getMonth()) %
          n ===
          0
      );
    case "Yearly":
      return (
        d.getMonth() === anchor.getMonth() &&
        d.getDate() === anchor.getDate() &&
        (d.getFullYear() - anchor.getFullYear()) % n === 0
      );
    default:
      return false;
  }
}
export function schedule(events, day) {
  return events
    .filter((e) => occurs(e, day))
    .map((e) => ({ ...e, on: key(day) }))
    .sort((a, b) => a.start - b.start);
}
export function change(events, old, next, one = false) {
  if (!old) return [...events, next];
  if (one && old.repeat !== "Never") {
    const list = events.map((e) =>
      e.id === old.id ? { ...e, skip: [...(e.skip || []), old.on] } : e,
    );
    return next
      ? [
          ...list,
          {
            ...next,
            id: crypto.randomUUID(),
            repeat: "Never",
            until: "",
            skip: [],
          },
        ]
      : list;
  }
  return next
    ? events.map((e) => (e.id === old.id ? next : e))
    : events.filter((e) => e.id !== old.id);
}
// Split each connected group of overlaps into the fewest available lanes.
export function layout(list) {
  const out = [];
  let group = [],
    ends = [];
  function flush() {
    for (const item of group) out.push({ ...item, columns: ends.length });
    group = [];
    ends = [];
  }
  for (const event of list) {
    if (ends.every((end) => end <= event.start)) flush();
    let lane = ends.findIndex((end) => end <= event.start);
    if (lane < 0) lane = ends.length;
    ends[lane] = event.end;
    group.push({ ...event, lane });
  }
  flush();
  return out;
}
export const empty = () => ({
  version: 2,
  events: [],
  titles: [],
  rows: [],
  prefs: { ...prefs },
});
export function initial(today = new Date()) {
  const first = monday(today);
  const samples = [
    [0, 8, 1, "Morning run", 0],
    [0, 10, 1.5, "Design studio", 2],
    [0, 13, 1, "Team sync", 1],
    [0, 16, 1.5, "Project review", 1],
    [1, 9, 1.5, "Deep work", 1],
    [1, 12, 1, "Lunch with Alex", 0],
    [1, 15, 2, "Database systems", 2],
    [2, 8, 1, "Pilates", 0],
    [2, 10, 2, "Product design", 1],
    [2, 14, 1, "Office hours", 2],
    [2, 17, 1, "Grocery run", 0],
    [3, 9, 1, "Weekly sync", 1],
    [3, 11, 1.5, "Algorithms", 2],
    [3, 15, 1, "Submit report", 4],
    [4, 8, 1, "Morning run", 0],
    [4, 10, 1.5, "DBMS exam", 3],
    [4, 13, 2, "Sprint planning", 1],
    [4, 17, 1, "Coffee with Sam", 0],
    [5, 10, 1.5, "Brunch", 0],
    [5, 14, 1.5, "Study group", 2],
    [6, 9, 1, "Yoga", 0],
    [6, 16, 1, "Plan the week", 1],
  ];
  return {
    ...empty(),
    ...newWorkspace(today),
    events: samples.map(([day, h, len, title, type], i) => ({
      id: "sample" + i,
      date: key(add(first, day)),
      start: h * 60,
      end: (h + len) * 60,
      title,
      type: types[type],
      repeat: "Never",
      alert: -1,
      notes: "",
      sample: true,
    })),
  };
}
const isString = (s) => typeof s === "string";
const isDate = (s) =>
  isString(s) && /^\d{4}-\d{2}-\d{2}$/.test(s) && key(date(s)) === s;
const validList = (a, check) =>
  Array.isArray(a) &&
  a.every((i) => i && isString(i.id) && i.id.length > 0 && check(i)) &&
  new Set(a.map((i) => i.id)).size === a.length;
function validEvent(e) {
  return (
    isString(e.title) &&
    (e.sourceUid === undefined || isString(e.sourceUid)) &&
    (e.taskId === undefined || (isString(e.taskId) && e.repeat === "Never")) &&
    types.includes(e.type) &&
    repeats.includes(e.repeat) &&
    (e.interval === undefined ||
      (Number.isInteger(e.interval) && e.interval >= 1 && e.interval <= 99)) &&
    (e.repeat !== "Custom days" ||
      (Array.isArray(e.weekdays) &&
        e.weekdays.length > 0 &&
        e.weekdays.length <= 7 &&
        new Set(e.weekdays).size === e.weekdays.length &&
        e.weekdays.every((n) => Number.isInteger(n) && n >= 0 && n <= 6))) &&
    isDate(e.date) &&
    Number.isInteger(e.start) &&
    Number.isInteger(e.end) &&
    e.start >= 0 &&
    e.start < 1440 &&
    e.end <= e.start + 1440 &&
    (e.allDay === undefined || typeof e.allDay === "boolean") &&
    (!e.allDay || (e.start === 0 && e.end === 1440)) &&
    (e.location === undefined || isString(e.location)) &&
    (e.until === undefined ||
      e.until === "" ||
      (isDate(e.until) && e.until >= e.date)) &&
    e.start < e.end &&
    isString(e.notes) &&
    [0, 5, 15, 30, 60, 1440, -1].includes(e.alert) &&
    (!e.skip || (Array.isArray(e.skip) && e.skip.every(isDate)))
  );
}
function validTitle(t) {
  return (
    mediaFields(t) &&
    [t.name, t.genre, t.notes].every(isString) &&
    ["Watched", "Watchlist"].includes(t.collection) &&
    ["Movie", "Series", "Anime"].includes(t.format) &&
    ["Watching", "Completed", "Rewatching", "On Hold"].includes(t.status) &&
    ["High", "Medium", "Low"].includes(t.priority) &&
    typeof t.favorite === "boolean" &&
    [t.episodes, t.seen, t.rating].every(Number.isSafeInteger) &&
    t.episodes > 0 &&
    t.seen >= 0 &&
    t.seen <= t.episodes &&
    t.rating >= 0 &&
    t.rating <= 10
  );
}
function validLimits(limits) {
  if (limits === undefined) return true;
  return (
    !!limits &&
    typeof limits === "object" &&
    !Array.isArray(limits) &&
    Object.entries(limits).every(
      ([period, value]) =>
        /^\d{4}-(0[1-9]|1[012])$/.test(period) &&
        Number.isSafeInteger(value) &&
        value > 0,
    )
  );
}
export function validate(data) {
  const config = data?.prefs;
  const validPrefs =
    config &&
    (config.palette === undefined ||
      (typeof config.palette === "string" &&
        Object.hasOwn(palettes, config.palette))) &&
    [undefined, 48, 60, 72, 90, 120].includes(config.scale) &&
    (config.zone === undefined ||
      config.zone === "" ||
      config.zone === "UTC" ||
      Intl.supportedValuesOf("timeZone").includes(config.zone)) &&
    [
      config.still,
      config.customAccent,
      config.shade,
      config.loads,
      config.taskDates,
      config.billDates,
    ].every((x) => x === undefined || typeof x === "boolean") &&
    [undefined, "Inter", "System UI", "Serif headings"].includes(config.font) &&
    [undefined, "Comfortable", "Compact"].includes(config.density) &&
    (config.board === undefined || typeof config.board === "boolean") &&
    ["Light", "Dark", "System"].includes(config.theme) &&
    ["Violet", "Teal", "Blue", "Emerald", "Amber", "Pink"].includes(
      config.accent,
    ) &&
    ["Watched", "Watchlist"].includes(config.collection) &&
    typeof config.classes === "boolean";
  if (
    data?.version !== 2 ||
    !validPrefs ||
    !validStudio(data, isDate) ||
    !validNotes(data.notes) ||
    !validProjects(data.projects, isDate) ||
    !validTargets(data.reviewTargets, isDate) ||
    !validWealth(data.wealth) ||
    (data.templates !== undefined &&
      !validList(
        data.templates,
        (t) => validEvent(t) && !t.taskId && t.repeat === "Never",
      )) ||
    !validAllocations(data.allocations) ||
    (data.habits !== undefined &&
      !validList(data.habits, (h) => validHabit(h, isDate))) ||
    (data.weekRules !== undefined && !validWeek(data.weekRules)) ||
    (data.bills !== undefined &&
      !validList(data.bills, (b) => validBill(b, isDate))) ||
    (data.tasks !== undefined &&
      !validList(data.tasks, (t) => taskCheck(t, isDate))) ||
    !validWorkspace(data, isDate) ||
    !validLimits(data.budgets) ||
    !validList(data.events, validEvent) ||
    !validList(
      data.rows,
      (r) =>
        validExtras(r) &&
        [r.label, r.category, r.payment].every(isString) &&
        Number.isSafeInteger(r.amount) &&
        (r.kind === undefined ||
          r.kind === "Expense" ||
          (r.kind === "Income" && r.amount >= 0)) &&
        isDate(r.date),
    ) ||
    !Number.isSafeInteger(
      data.rows.reduce((n, r) => n + Math.abs(r.amount), 0),
    ) ||
    (data.viewings !== undefined &&
      !validList(data.viewings, (v) => validViewing(v, isDate))) ||
    !validList(data.titles, validTitle)
  )
    throw Error("Choose a valid Unified 2 backup.");
  return data;
}
export function reminders(data, now, last) {
  const minute = Math.floor(+now / 60000);
  const previous = Math.max(minute - 15, last ?? minute - 1);
  const start = new Date(previous * 60000);
  // Include the full local day after tomorrow for a one-day alert across DST.
  return days(start, 4)
    .flatMap((d) => schedule(data.events, d))
    .flatMap((e) => {
      if (
        e.taskId &&
        data.tasks?.some((t) => t.id === e.taskId && t.status === "Done")
      )
        return [];
      if (e.alert < 0 || (!data.prefs.classes && e.type === "Class")) return [];
      const at = Math.floor(+new Date(e.on + "T" + time(e.start)) / 60000);
      const due = at - e.alert;
      if (due <= previous || due > minute || at < minute) return [];
      return [
        {
          id: e.id + "-" + due,
          body: e.title + " · " + (e.allDay ? "All day" : clock(e.start)),
        },
      ];
    });
}

// Keep earlier occurrences, including any prior exceptions, on the old ID.
export function changeFollowing(events, item, next) {
  if (!item.on || item.on <= item.date) return change(events, item, next);
  const before = {
    ...events.find((e) => e.id === item.id),
    until: key(add(date(item.on), -1)),
    skip: (item.skip || []).filter((k) => k < item.on),
  };
  const result = change(events, item, before);
  if (next) {
    const after = {
      ...next,
      id: crypto.randomUUID(),
      skip: (next.skip || []).filter((k) => k >= item.on),
    };
    delete after.sourceUid;
    result.push(after);
  }
  return result;
}
