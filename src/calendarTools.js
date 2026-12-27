import { defaultWeek, propose } from "./week.js";
import { add, days, date, key, schedule } from "./model.js";
import { dailyPlan } from "./planning.js";
export function yearDays(day) {
  const start = new Date(day.getFullYear(), 0, 1, 12);
  return days(
    start,
    new Date(day.getFullYear(), 1, 29).getMonth() === 1 ? 366 : 365,
  );
}
// Only recurring entries need a rules check on every date of the heatmap.
export function yearIndex(events, dates) {
  const recurring = events.filter((e) => e.repeat !== "Never");
  const index = new Map(dates.map((d) => [key(d), schedule(recurring, d)]));
  for (const e of events) {
    if (e.repeat === "Never" && !e.skip?.includes(e.date))
      index.get(e.date)?.push(e);
  }
  return index;
}
export function weekNumber(day) {
  const thu = add(day, 3 - ((day.getDay() + 6) % 7));
  const year = thu.getFullYear();
  return (
    1 +
    Math.floor(
      (Date.UTC(year, thu.getMonth(), thu.getDate()) - Date.UTC(year, 0, 1)) /
        604800000,
    )
  );
}
const formats = new Map();
export function zoneLabel(day, minutes, zone) {
  const local = new Date(day);
  local.setHours(0, minutes, 0, 0);
  if (!formats.has(zone))
    formats.set(
      zone,
      new Intl.DateTimeFormat("en-GB", {
        timeZone: zone,
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      }),
    );
  const formatter = formats.get(zone);
  const p = Object.fromEntries(
    formatter.formatToParts(local).map((part) => [part.type, part.value]),
  );
  const stamp = p.year + "-" + p.month + "-" + p.day;
  return (
    p.hour +
    ":" +
    p.minute +
    (stamp === key(day) ? "" : stamp < key(day) ? " −1" : " +1")
  );
}
export function eventTemplate(entry) {
  const {
    title,
    type,
    alert,
    start,
    end,
    location = "",
    notes = "",
    allDay = false,
  } = entry;
  return {
    id: crypto.randomUUID(),
    date: "2000-01-01",
    repeat: "Never",
    title,
    type,
    alert,
    start,
    end,
    location,
    notes,
    allDay,
  };
}
export function draftCopy(entry, day) {
  const { id, ...draft } = eventTemplate(entry);
  return { ...draft, date: day };
}
export function loadSummary(events, dates) {
  const plans = dates.map((day) => dailyPlan(events, day));
  return {
    plans,
    minutes: plans.reduce((n, p) => n + p.minutes, 0),
    conflicts: plans.filter((p) => p.doubleBooked).length,
  };
}
export const zoneChoices = Intl.supportedValuesOf("timeZone")
  .concat("UTC")
  .sort();

// Propose replacement times only for elapsed, singly linked blocks. Their
// existing IDs, notes and alarms stay intact, and due dates never move.
export function missedTasks(data, now) {
  const today = key(now);
  const out = [];
  const linked = new Map();
  for (const e of data.events)
    if (e.taskId) linked.set(e.taskId, linked.has(e.taskId) ? null : e);
  for (const task of data.tasks || []) {
    if (task.status === "Done") continue;
    const block = linked.get(task.id);
    if (!block) continue;
    if (
      block.repeat !== "Never" ||
      block.allDay ||
      block.skip?.includes(block.date)
    )
      continue;
    const end = add(date(block.date), Math.floor(block.end / 1440));
    if (
      key(end) < today ||
      (key(end) === today &&
        block.end % 1440 <= now.getHours() * 60 + now.getMinutes())
    )
      out.push({ ...task, estimate: block.end - block.start });
  }
  return out;
}
export function reflow(data, now, ids) {
  const selected = missedTasks(data, now).filter((t) => ids.includes(t.id));
  const rules = data.weekRules || defaultWeek;
  const { blocks, unplaced } = propose(
    data.events.map((e) =>
      ids.includes(e.taskId) ? { ...e, taskId: undefined } : e,
    ),
    selected,
    key(now),
    rules,
    now,
  );
  // The old blocks have ended, but preserve recent breaks while proposing slots.
  const moved = blocks.map((b) => {
    const old = data.events.find((e) => e.taskId === b.taskId);
    return { ...old, date: b.date, start: b.start, end: b.end };
  });
  return {
    moved,
    unplaced,
    events: data.events.map((e) => moved.find((b) => b.id === e.id) || e),
  };
}
// Calendar-only references. Never serialize them as appointments or ICS entries.
export function dueMarkers(data) {
  const due = new Map();
  function add(item, kind) {
    const list = due.get(item.due) || [];
    list.push({ kind, item });
    due.set(item.due, list);
  }
  if (data.prefs.taskDates)
    for (const task of data.tasks || [])
      if (task.due && task.status !== "Done") add(task, "Task");
  if (data.prefs.billDates)
    for (const bill of data.bills || []) if (!bill.paused) add(bill, "Bill");
  return due;
}
