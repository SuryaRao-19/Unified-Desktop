import { key, date, add, days } from "./model.js";
export const weekdayNames = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
export const habitColors = [
  "#7557cb",
  "#178875",
  "#c86b3e",
  "#3675bf",
  "#c14779",
  "#688640",
];
export const habitSymbols = [
  "Activity",
  "Book",
  "Water",
  "Mind",
  "Walk",
  "Practice",
  "Rest",
  "Grow",
];
export const weekPattern = [1, 2, 3, 4, 5, 6, 0];
export const latest = (h) => h.rules[h.rules.length - 1];
export const archived = (h) => !latest(h).days.length;
export function newHabit(today) {
  return {
    id: crypto.randomUUID(),
    name: "",
    symbol: "Activity",
    color: habitColors[0],
    rules: [{ from: today, days: weekPattern, goal: 1 }],
    log: {},
  };
}
export function ruleFor(h, day) {
  for (let i = h.rules.length - 1; i >= 0; i--)
    if (h.rules[i].from <= day) return h.rules[i];
  return null;
}
export function statusOn(h, day) {
  const r = ruleFor(h, day);
  const due = !!r && r.days.includes(date(day).getDay());
  const count = h.log[day] || 0,
    goal = r?.goal || 1;
  return { due, count, goal, done: due && count >= goal };
}
export function scheduleHabit(h, rule) {
  const rules = h.rules.filter((r) => r.from < rule.from);
  const prior = rules.at(-1);
  if (
    !prior ||
    prior.goal !== rule.goal ||
    prior.days.join() !== rule.days.join()
  )
    rules.push(rule);
  return { ...h, rules };
}
export function archiveHabit(h, today) {
  const restore = [...h.rules].reverse().find((r) => r.days.length);
  const rule = {
    from: today,
    days: archived(h) ? restore?.days || weekPattern : [],
    goal: latest(h).goal,
  };
  // Preserve the last pattern when the first schedule is archived on its first day.
  const next = scheduleHabit(h, rule);
  if (!rule.days.length) return { ...next, resumeDays: latest(h).days };
  return {
    ...scheduleHabit(h, { ...rule, days: h.resumeDays || rule.days }),
    resumeDays: undefined,
  };
}
export function recordHabit(h, day, count, today) {
  if (
    day > today ||
    !statusOn(h, day).due ||
    !Number.isInteger(count) ||
    count < 0 ||
    count > 999
  )
    return h;
  const log = { ...h.log };
  if (count) log[day] = count;
  else delete log[day];
  return { ...h, log };
}
// Count scheduled days in [start,end), using calendar dates rather than elapsed hours.
function dayNumber(d) {
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000;
}
export function scheduledBetween(h, start, end) {
  let n = 0;
  for (const [i, r] of h.rules.entries()) {
    if (!r.days.length || r.from >= end) continue;
    const left = r.from > start ? r.from : start;
    const next = h.rules[i + 1]?.from;
    const right = next && next < end ? next : end;
    if (left >= right) continue;
    const first = date(left);
    const length = dayNumber(date(right)) - dayNumber(first);
    n += Math.floor(length / 7) * r.days.length;
    for (let j = 0; j < length % 7; j++)
      if (r.days.includes((first.getDay() + j) % 7)) n++;
  }
  return n;
}
export function streaks(h, today) {
  const complete = Object.keys(h.log)
    .filter((day) => day <= today && statusOn(h, day).done)
    .sort();
  let longest = 0,
    current = 0,
    last = "";
  for (const d of complete) {
    current = last && scheduledBetween(h, last, d) === 1 ? current + 1 : 1;
    longest = Math.max(current, longest);
    last = d;
  }
  // Today can still be completed. Rest days and archive periods never count as misses.
  if (last && scheduledBetween(h, last, today) > 1) current = 0;
  return { current, longest, total: complete.length };
}
export function habitMonth(habits, month, today) {
  const start = date(month + "-01");
  const last = new Date(start.getFullYear(), start.getMonth() + 1, 0);
  const calendar = days(start, last.getDate()).map((d) => {
    const day = key(d),
      states = habits.map((h) => statusOn(h, day)).filter((s) => s.due);
    return {
      day,
      scheduled: states.length,
      complete: states.filter((s) => s.done).length,
      future: day > today,
    };
  });
  const elapsed = calendar.filter((d) => !d.future);
  const total = elapsed.reduce((n, d) => n + d.scheduled, 0);
  const done = elapsed.reduce((n, d) => n + d.complete, 0);
  return {
    calendar,
    total,
    done,
    rate: total ? Math.round((done / total) * 100) : null,
  };
}
function pattern(v) {
  return (
    Array.isArray(v) &&
    new Set(v).size === v.length &&
    v.every((n) => Number.isInteger(n) && n >= 0 && n < 7)
  );
}
export function validHabit(h, isDate) {
  return (
    typeof h.name === "string" &&
    !!h.name.trim() &&
    habitSymbols.includes(h.symbol) &&
    habitColors.includes(h.color) &&
    Array.isArray(h.rules) &&
    h.rules.length > 0 &&
    h.rules.every(
      (r, i) =>
        r &&
        isDate(r.from) &&
        (!i || r.from > h.rules[i - 1].from) &&
        pattern(r.days) &&
        Number.isInteger(r.goal) &&
        r.goal > 0 &&
        r.goal <= 999,
    ) &&
    (h.resumeDays === undefined || pattern(h.resumeDays)) &&
    !!h.log &&
    typeof h.log === "object" &&
    !Array.isArray(h.log) &&
    Object.entries(h.log).every(
      ([k, v]) => isDate(k) && Number.isInteger(v) && v > 0 && v <= 999,
    )
  );
}
