import { key, date, days } from "./model.js";
import { finished, taskOrder, blockFor } from "./work.js";
import { portions } from "./planning.js";

export const defaultWeek = {
  start: 540,
  end: 1080,
  buffer: 10,
  weekends: true,
  afterDue: true,
  balance: true,
};
export function candidates(data) {
  const taken = new Set(data.events.map((e) => e.taskId));
  return (data.tasks || [])
    .filter((t) => !finished(t) && !taken.has(t.id))
    .sort(taskOrder);
}
export function validWeek(w) {
  return (
    !!w &&
    Number.isInteger(w.start) &&
    Number.isInteger(w.end) &&
    w.start >= 0 &&
    w.end <= 1440 &&
    w.start < w.end &&
    [0, 5, 10, 15, 30].includes(w.buffer) &&
    [w.weekends, w.afterDue, w.balance].every((v) => typeof v === "boolean")
  );
}
// Calendar portions also include the visible tail of an overnight booking.
// Split gaps instead of mutating the calendar while drafting a plan.
function subtract(gaps, start, end) {
  return gaps.flatMap(([a, b]) => {
    if (end <= a || start >= b) return [[a, b]];
    const pieces = [];
    if (a < start) pieces.push([a, start]);
    if (end < b) pieces.push([end, b]);
    return pieces;
  });
}
const freeMinutes = (gaps) => gaps.reduce((sum, [a, b]) => sum + b - a, 0);
export function weekWindows(events, from, w, now) {
  if (!validWeek(w) || !from || key(date(from)) !== from) return [];
  return days(date(from), 7).map((d) => {
    const day = key(d);
    const off = !w.weekends && [0, 6].includes(d.getDay());
    const start =
      day === key(now)
        ? Math.max(w.start, now.getHours() * 60 + now.getMinutes() + 1)
        : w.start;
    const span = off || day < key(now) ? 0 : Math.max(0, w.end - start);
    let gaps = span ? [[start, w.end]] : [];
    for (const e of portions(events, d)) {
      gaps = subtract(gaps, e.start - w.buffer, e.end + w.buffer);
    }
    return { day, off, span, gaps, capacity: freeMinutes(gaps), booked: 0 };
  });
}
function reserve(day, block, w) {
  day.gaps = subtract(day.gaps, block.start - w.buffer, block.end + w.buffer);
  day.booked += block.end - block.start;
}
function optionsFor(task, windows, w) {
  return windows
    .filter((d) => w.afterDue || !task.due || d.day <= task.due)
    .flatMap((d) =>
      d.gaps.flatMap(([a, b]) => {
        const start = Math.ceil(a / 5) * 5;
        return start + task.estimate <= b ? [{ day: d, start, end: b }] : [];
      }),
    );
}
export function propose(events, tasks, from, w, now) {
  const windows = weekWindows(events, from, w, now);
  const blocks = [],
    unplaced = [];
  const booked = new Set(events.map((e) => e.taskId));
  for (const task of [...tasks].sort(taskOrder)) {
    if (finished(task) || booked.has(task.id)) continue;
    const choices = optionsFor(task, windows, w);
    if (!choices.length) {
      unplaced.push(task);
      continue;
    }
    // Prefer on-time options, then earliest overdue option, then the least loaded day.
    choices.sort((a, b) => {
      if (task.due) {
        const lateA = a.day.day > task.due,
          lateB = b.day.day > task.due;
        if (lateA !== lateB) return Number(lateA) - Number(lateB);
        if (lateA && lateB) return a.day.day.localeCompare(b.day.day);
      }
      return w.balance
        ? b.day.capacity - b.day.booked - (a.day.capacity - a.day.booked)
        : 0;
    });
    const { day, start } = choices[0],
      block = blockFor(task, day.day, start);
    blocks.push(block);
    booked.add(task.id);
    reserve(day, block, w);
  }
  return { windows, blocks, unplaced };
}
export function alternatives(data, task, blocks, from, w, now) {
  const windows = weekWindows(data.events, from, w, now);
  for (const block of blocks) {
    const day = windows.find((d) => d.day === block.date);
    if (day && block.taskId !== task.id) reserve(day, block, w);
  }
  return optionsFor(task, windows, w).map(({ day, start, end }) => ({
    date: day.day,
    start,
    last: end - task.estimate,
  }));
}
export function verifyPlan(data, blocks, from, w, now) {
  const todo = new Map(candidates(data).map((t) => [t.id, t]));
  const windows = weekWindows(data.events, from, w, now);
  if (!blocks.length) return false;
  for (const b of blocks) {
    const t = todo.get(b.taskId),
      d = windows.find((day) => day.day === b.date);
    if (
      !t ||
      !d ||
      t.title !== b.title ||
      b.end !== b.start + t.estimate ||
      !Number.isInteger(b.start) ||
      !d.gaps.some(([a, z]) => a <= b.start && z >= b.end) ||
      (!w.afterDue && t.due && t.due < b.date)
    )
      return false;
    todo.delete(t.id);
    reserve(d, b, w);
  }
  return true;
}
