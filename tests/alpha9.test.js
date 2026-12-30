import test from "node:test";
import assert from "node:assert/strict";
import {
  date,
  key,
  add,
  occurs,
  changeFollowing,
  validate,
  initial,
  empty,
  schedule,
} from "../src/model.js";
import {
  yearDays,
  zoneLabel,
  weekNumber,
  eventTemplate,
  draftCopy,
  missedTasks,
  reflow,
  loadSummary,
} from "../src/calendarTools.js";
import { parseQuick, overlap } from "../src/planning.js";
import { blockFor } from "../src/work.js";
import { palettes, colors } from "../src/appearance.js";
const day = date("2026-12-23"),
  tomorrow = add(day, 1);
const parse = (text) => parseQuick(text, tomorrow, day);
const event = {
  id: "first",
  date: key(day),
  start: 540,
  end: 600,
  title: "Morning run",
  type: "Personal",
  repeat: "Weekly",
  alert: -1,
  notes: "",
};
test("seven palettes and custom dashboard arrangements round trip", () => {
  for (const palette of Object.keys(palettes)) {
    const data = initial(day);
    data.prefs = {
      ...data.prefs,
      palette,
      scale: 120,
      zone: "UTC",
      still: true,
    };
    data.home.widths = { Focus: "Full", Journal: "Half" };
    data.home.order = [
      "Focus",
      "Tasks",
      "Expenses",
      "Journal",
      "Schedule",
      "WatchVault",
    ];
    const copy = JSON.parse(JSON.stringify(data));
    assert.deepEqual(validate(copy), data);
    assert.match(colors(palette)["--paper"], /^#[0-9a-f]{6}$/i);
  }
});
test("reject invalid view configuration and schedule fields", () => {
  for (const prefs of [
    { scale: 0 },
    { palette: "__proto__" },
    { zone: "Nowhere/Home" },
    { still: 1 },
    { font: "css" },
  ]) {
    const data = empty();
    assert.throws(() =>
      validate({ ...data, prefs: { ...data.prefs, ...prefs } }),
    );
  }
  for (const fields of [
    { repeat: "Custom days" },
    { repeat: "Custom days", weekdays: [8] },
    { interval: 0 },
    { interval: 1.5 },
  ]) {
    assert.throws(() =>
      validate({ ...empty(), events: [{ ...event, ...fields }] }),
    );
  }
  assert.throws(() => validate({ ...empty(), templates: [event] }));
});
test("typed time ranges with recurrence, location and category", () => {
  assert.deepEqual(
    parse("Sync every other Monday 9am–10am remind 5m #work @ Studio B"),
    {
      date: "2026-12-28",
      start: 540,
      end: 600,
      title: "Sync",
      allDay: false,
      repeat: "Weekly",
      interval: 2,
      alert: 5,
      type: "Work",
      location: "Studio B",
    },
  );
  assert.equal(parse("Call tomorrow from 11pm to 1am").end, 1500);
  assert.equal(parse("Lunch day after tomorrow noon").date, "2026-12-25");
  assert.equal(parse("Meet in 2 weeks at noon").date, "2027-01-06");
  assert.equal(parse("Shop in 13 hours").date, "2026-12-24");
  assert.equal(parse("Present today at 9 am every month").repeat, "Monthly");
  assert.equal(parse("Walk in 30 min for 45m").end, 795);
});
test("ignore invalid range, duration and alert", () => {
  for (const text of [
    "Trip tomorrow all day for 1h",
    "Lunch tomorrow noon to noon",
    "Review 5pm to 6pm for 1h",
    "Pay 7pm remind 3min",
    "Tea tomorrow at 25:00",
  ])
    assert.equal(parse(text), null, text);
});
test("ISO weeks and leap year navigation", () => {
  assert.equal(weekNumber(date("2021-01-01")), 53);
  assert.equal(weekNumber(date("2024-12-31")), 1);
  assert.equal(yearDays(date("2024-02-29")).length, 366);
  assert.equal(yearDays(day).length, 365);
  assert.equal(key(yearDays(day).at(-1)), "2026-12-31");
});
test("custom weekdays are anchored to Monday even around DST transitions", () => {
  const base = date("2026-03-04");
  const e = {
    ...event,
    date: key(base),
    repeat: "Custom days",
    weekdays: [1, 3, 5],
    interval: 2,
  };
  assert.deepEqual(
    Array.from({ length: 17 }, (_, i) => i).filter((i) =>
      occurs(e, add(base, i)),
    ),
    [0, 2, 12, 14, 16],
  );
  assert.ok(occurs({ ...e, repeat: "Daily", interval: 5 }, add(base, 5)));
  assert.ok(occurs({ ...e, repeat: "Weekly" }, add(base, 14)));
});
test("monthly and yearly repeats skip non-existent dates", () => {
  assert.ok(
    !occurs(
      { ...event, date: "2024-02-29", repeat: "Yearly" },
      date("2025-02-28"),
    ),
  );
  assert.ok(
    occurs(
      { ...event, date: "2024-02-29", repeat: "Yearly" },
      date("2028-02-29"),
    ),
  );
  assert.ok(
    !occurs(
      { ...event, date: "2026-01-31", repeat: "Monthly" },
      date("2026-02-28"),
    ),
  );
  assert.ok(
    occurs(
      { ...event, date: "2026-01-31", repeat: "Monthly", interval: 2 },
      date("2026-03-31"),
    ),
  );
});
test("this and following splits without losing previous or future exceptions", () => {
  const old = {
    ...event,
    skip: ["2026-12-30", "2027-01-13"],
    sourceUid: "abc",
  };
  const edited = changeFollowing(
    [old],
    { ...old, on: "2027-01-06" },
    { ...old, date: "2027-01-06", title: "Revised" },
  );
  assert.deepEqual(edited[0].skip, ["2026-12-30"]);
  assert.deepEqual(edited[1].skip, ["2027-01-13"]);
  assert.equal(edited[1].sourceUid, undefined);
  assert.equal(schedule(edited, day)[0].title, old.title);
  assert.equal(schedule(edited, date("2027-01-06"))[0].title, "Revised");
  assert.equal(schedule(edited, date("2027-01-13")).length, 0);
  assert.equal(
    changeFollowing([old], { ...old, on: "2027-01-06" }, null)[0].until,
    "2027-01-05",
  );
});
test("templates and copies never transfer task or source identities", () => {
  const old = {
    ...event,
    sourceUid: "source",
    taskId: "task",
    skip: ["2027-01-06"],
  };
  const template = eventTemplate(old);
  assert.notEqual(template.id, old.id);
  validate({ ...empty(), templates: [template] });
  const copy = draftCopy(old, key(tomorrow));
  for (const prop of ["taskId", "sourceUid", "skip", "id"])
    assert.equal(copy[prop], undefined);
  assert.equal(copy.repeat, "Never");
  assert.equal(copy.date, key(tomorrow));
});
test("zone display follows seasonal offset relative to UTC", () => {
  for (const stamp of ["2026-01-05", "2026-07-05"]) {
    const d = date(stamp);
    const min = d.getHours() * 60 + d.getMinutes();
    const hours = (d.getUTCHours() + (stamp.includes("01-") ? 19 : 20)) % 24;
    assert.ok(
      zoneLabel(d, min, "America/New_York").startsWith(
        String(hours).padStart(2, "0") + ":",
      ),
    );
  }
});
test("workload merges overlaps and counts overnight fragments", () => {
  const list = [
    { ...event, start: 1410, end: 1470 },
    { ...event, date: key(tomorrow), start: 0, end: 45, id: "b" },
  ];
  const summary = loadSummary(list, [day, tomorrow]);
  assert.equal(summary.minutes, 75);
  assert.equal(summary.conflicts, 1);
});
test("catch-up preserves metadata, excludes completed tasks, respects overnight work", () => {
  const data = initial(day);
  data.tasks = [
    { id: "t-0", title: "Draft spec", priority: "High", status: "In progress", due: key(day), project: "Work", notes: "", estimate: 30, steps: [], repeat: "Once", doneOn: "" },
    { id: "t-1", title: "Study notes", priority: "Medium", status: "To do", due: key(day), project: "Study", notes: "", estimate: 45, steps: [], repeat: "Once", doneOn: "" },
    { id: "t-2", title: "Errands", priority: "Low", status: "To do", due: key(day), project: "Personal", notes: "", estimate: 20, steps: [], repeat: "Once", doneOn: "" },
    { id: "t-3", title: "Walk", priority: "Low", status: "Done", due: key(day), project: "Personal", notes: "", estimate: 20, steps: [], repeat: "Once", doneOn: key(day) },
    { id: "t-4", title: "Send update", priority: "Medium", status: "To do", due: key(add(day, 1)), project: "Work", notes: "", estimate: 15, steps: [], repeat: "Once", doneOn: "" },
  ];
  const old = key(add(day, -1));
  data.events = data.tasks.map((t, i) => ({
    ...blockFor(t, old, 540),
    notes: "Saved notes",
    ...(i === 1 ? { start: 1380, end: 2220 } : {}),
  }));
  const missed = missedTasks(data, day);
  assert.equal(missed.length, 3);
  const { moved, events } = reflow(
    data,
    day,
    missed.map((t) => t.id),
  );
  assert.equal(moved.length, 3);
  for (const e of moved) {
    assert.equal(e.notes, "Saved notes");
    assert.equal(e.id, "block-" + e.taskId);
    assert.equal(overlap(events, e).length, 0);
    assert.ok(e.date >= key(day));
  }
  validate({ ...data, events });
  assert.equal(data.events[0].date, old);
});
test("due date overlays omit paused bills and completed tasks", async () => {
  const { dueMarkers } = await import("../src/calendarTools.js");
  const data = initial(day);
  data.tasks = [
    { id: "t-0", title: "Draft spec", priority: "High", status: "In progress", due: key(day), project: "Work", notes: "", estimate: 30, steps: [], repeat: "Once", doneOn: "" },
    { id: "t-1", title: "Study notes", priority: "Medium", status: "To do", due: key(day), project: "Study", notes: "", estimate: 45, steps: [], repeat: "Once", doneOn: "" },
    { id: "t-2", title: "Errands", priority: "Low", status: "To do", due: key(day), project: "Personal", notes: "", estimate: 20, steps: [], repeat: "Once", doneOn: "" },
    { id: "t-3", title: "Walk", priority: "Low", status: "Done", due: key(day), project: "Personal", notes: "", estimate: 20, steps: [], repeat: "Once", doneOn: key(day) },
  ];
  data.bills = [
    { label: "Rent", due: key(day) },
    { label: "Inactive", due: key(day), paused: true },
  ];
  assert.equal(dueMarkers(data).size, 0);
  data.prefs.taskDates = data.prefs.billDates = true;
  const markers = dueMarkers(data).get(key(day));
  assert.equal(markers.length, 4);
  assert.equal(markers.at(-1).item.label, "Rent");
});
test("heatmap matches schedule with repeating and excluded dates", async () => {
  const { yearIndex } = await import("../src/calendarTools.js");
  const dates = yearDays(day);
  const events = [
    ...initial(day).events,
    event,
    { ...event, repeat: "Never", id: "removed", skip: [key(day)] },
  ];
  const map = yearIndex(events, dates);
  for (const d of dates)
    assert.equal(map.get(key(d)).length, schedule(events, d).length);
});
