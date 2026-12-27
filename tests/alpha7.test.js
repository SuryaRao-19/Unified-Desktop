import test from "node:test";
import assert from "node:assert/strict";
import {
  validate,
  empty,
  date,
  key,
  add,
  days,
  initial,
} from "../src/model.js";
import { blockFor, freshTask } from "../src/work.js";
import {
  propose,
  verifyPlan,
  defaultWeek,
  candidates,
  alternatives,
  weekWindows,
} from "../src/week.js";
import {
  latest,
  newHabit,
  streaks,
  statusOn,
  recordHabit,
  scheduledBetween,
  archiveHabit,
  scheduleHabit,
  habitMonth,
} from "../src/habits.js";
import { mergeLimits, budgetReview } from "../src/allocations.js";
import { journalMonth, blankEntry } from "../src/diaryTools.js";
const monday = "2027-02-01";
const now = new Date(monday + "T08:00:00");
const rule = { ...defaultWeek, balance: false };
const task = (title = "Read", estimate = 45, due = monday) => ({
  ...freshTask(due),
  title,
  estimate,
});
const event = {
  date: monday,
  id: "meeting",
  type: "Personal",
  title: "Lunch",
  notes: "",
  alert: 15,
  start: 540,
  end: 570,
  repeat: "Never",
};
const build = (events, tasks, w = rule) =>
  propose(events, tasks, monday, w, now);
test("planning respects busy intervals, buffers and the previous night", () => {
  const overnight = {
    ...event,
    date: "2027-01-31",
    start: 1330,
    end: 1440 + 600,
  };
  const events = [overnight, { ...event, allDay: true, start: 0, end: 1440 }];
  const tasks = [task("Write"), task("Walk")];
  const { blocks } = build(events, tasks);
  assert.deepEqual(
    blocks.map((b) => b.start),
    [610, 665],
  );
  assert.ok(verifyPlan({ events, tasks }, blocks, monday, rule, now));
  assert.equal(
    verifyPlan({ events, tasks }, [blocks[0], blocks[0]], monday, rule, now),
    false,
  );
  assert.equal(
    verifyPlan(
      { events, tasks },
      blocks,
      monday,
      rule,
      new Date(monday + "T11:00:00"),
    ),
    false,
  );
});
test("higher priority wins a tight window, with no placements past hard deadlines", () => {
  const tasks = [task("Normal"), { ...task("Urgent"), priority: "High" }];
  const strict = { ...rule, end: 590, afterDue: false };
  const { blocks, unplaced } = build([], tasks, strict);
  assert.deepEqual(
    blocks.map((b) => b.title),
    ["Urgent"],
  );
  assert.equal(unplaced[0].title, "Normal");
  const relaxed = build([], tasks, { ...strict, afterDue: true });
  assert.equal(relaxed.blocks[1].date, "2027-02-02");
});
test("balance fills less busy days but never displaces existing linked tasks", () => {
  const tasks = [
    task("A", 30, ""),
    task("B", 30, ""),
    task("C", 30, ""),
    { ...task("Done"), status: "Done" },
  ];
  const events = [blockFor(tasks[0], monday, 660)];
  const todo = candidates({ events, tasks });
  assert.equal(todo.length, 2);
  const { blocks } = build(events, tasks, defaultWeek);
  assert.deepEqual(
    blocks.map((b) => b.date),
    ["2027-02-02", "2027-02-03"],
  );
  assert.equal(
    verifyPlan(
      { events, tasks: [...tasks].map((t) => ({ ...t, estimate: 35 })) },
      blocks,
      monday,
      defaultWeek,
      now,
    ),
    false,
  );
});
test("moving a proposal keeps the other blocks reserved and honors weekdays", () => {
  const tasks = [task(), task("Write")],
    w = { ...rule, weekends: false };
  const { blocks } = build([], tasks, w);
  const options = alternatives(
    { events: [] },
    tasks[0],
    blocks,
    monday,
    w,
    now,
  );
  assert.equal(options[0].last, 540);
  assert.equal(options.at(-1).date, "2027-02-05");
  assert.equal(
    weekWindows([], monday, { ...rule, start: rule.end }, now).length,
    0,
  );
});
test("all candidate blocks stay conflict-free across 120 varied synthetic weeks", () => {
  for (let i = 0; i < 120; i++) {
    const events = Array.from({ length: 12 }, (_, j) => {
      const start = 420 + ((i * 83 + j * 97) % 750);
      return {
        ...event,
        id: String(j),
        start,
        end: start + 15 + ((j * 9 + i * 13) % 130),
        date: key(add(date(monday), (j + i) % 7)),
      };
    });
    const tasks = Array.from({ length: 16 }, (_, j) =>
      task("Item " + j, ((j * 17 + i * 7) % 130) + 1, ""),
    );
    const w = {
      ...rule,
      buffer: [0, 5, 10, 15, 30][i % 5],
      weekends: i % 2 === 0,
      balance: i % 3 === 0,
    };
    const { blocks } = build(events, tasks, w);
    assert.ok(verifyPlan({ events, tasks }, blocks, monday, w, now));
    for (const b of blocks) {
      assert.ok(b.start >= w.start && b.end <= w.end);
      assert.ok(
        [...events, ...blocks].every(
          (e) =>
            e === b ||
            b.date !== e.date ||
            b.end + w.buffer <= e.start ||
            e.end + w.buffer <= b.start,
        ),
      );
    }
  }
});
const routine = {
  ...newHabit(monday),
  name: "Read",
  rules: [{ from: monday, days: [1, 3, 5], goal: 2 }],
};
test("rest days and open days preserve streaks while missed dates break them", () => {
  let h = recordHabit(routine, monday, 2, monday);
  h = recordHabit(h, "2027-02-03", 2, "2027-02-03");
  assert.deepEqual(streaks(h, "2027-02-05"), {
    current: 2,
    longest: 2,
    total: 2,
  });
  assert.equal(streaks(h, "2027-02-06").current, 0);
  assert.equal(recordHabit(h, "2027-02-02", 2, "2027-02-08"), h);
  assert.equal(recordHabit(h, "2027-02-12", 2, "2027-02-08"), h);
});
test("schedule changes preserve prior daily counts and monthly denominators", () => {
  const old = recordHabit(routine, monday, 2, monday);
  const h = scheduleHabit(old, { from: "2027-02-03", days: [3, 4], goal: 3 });
  assert.ok(statusOn(h, monday).done);
  assert.equal(statusOn(h, "2027-02-03").goal, 3);
  const report = habitMonth([h], "2027-02", "2027-02-04");
  assert.equal(report.total, 3);
  assert.equal(report.rate, 33);
  assert.equal(habitMonth([h], "2028-02", "2027-02-04").calendar.length, 29);
});
test("archive skips inactive dates and restores the original pattern", () => {
  const h = archiveHabit(routine, monday);
  assert.equal(latest(h).days.length, 0);
  const restored = archiveHabit(h, "2027-02-08");
  assert.deepEqual(latest(restored).days, [1, 3, 5]);
  assert.equal(scheduledBetween(restored, monday, "2027-02-15"), 3);
  assert.doesNotThrow(() => validate({ ...empty(), habits: [restored] }));
});
test("scheduled date arithmetic matches day-by-day counting across leap year and DST", () => {
  const h = scheduleHabit(routine, {
    from: "2027-12-30",
    days: [2, 4, 6, 0],
    goal: 1,
  });
  const calendar = days(date(monday), 520);
  const actual = calendar.filter((d) => statusOn(h, key(d)).due).length;
  assert.equal(
    scheduledBetween(h, monday, key(add(date(monday), 520))),
    actual,
  );
});
test("category limits net refunds, ignore income and count only the requested month", () => {
  const testRow = { date: monday, category: " food ", amount: 900 };
  const rows = [
    testRow,
    { ...testRow, amount: -100 },
    { ...testRow, kind: "Income" },
    { ...testRow, date: "2027-01-31" },
    { ...testRow, category: "Other" },
  ];
  const report = budgetReview(rows, "2027-02", [{ name: "Food", limit: 1000 }]);
  assert.equal(report.alerts[0].state, "Near limit");
  assert.equal(report.alerts[0].remaining, 200);
  assert.equal(report.outside, 900);
});
test("copying limits preserves the current month and exact boundary warnings", () => {
  const caps = mergeLimits(
    [{ name: "Rent", limit: 500 }],
    [
      { name: "RENT", limit: 1000 },
      { name: "Travel", limit: 300 },
    ],
  );
  const rows = [
    { date: monday, category: "Rent", amount: 500 },
    { date: monday, category: "Travel", amount: 310 },
  ];
  assert.equal(caps.length, 2);
  assert.deepEqual(
    budgetReview(rows, "2027-02", caps).alerts.map((c) => c.state),
    ["Over limit", "At limit"],
  );
});
test("private insights aggregate only the selected month and deduplicate tag spellings", () => {
  const entry = {
    ...blankEntry(),
    text: "A clear morning",
    mood: "Good",
    tags: "Water, #water, nature",
    favorite: true,
  };
  const entries = {
    [monday]: entry,
    "2027-02-03": blankEntry(),
    "2027-01-31": entry,
  };
  const before = JSON.stringify(entries);
  const report = journalMonth(entries, "2027-02");
  assert.equal(report.wordCount, 3);
  assert.equal(report.favorites, 1);
  assert.equal(report.counts.Good, 1);
  assert.equal(report.counts["No mood"], 1);
  assert.equal(report.writingDays, 1);
  assert.deepEqual(report.tags, [
    ["nature", 1],
    ["water", 1],
  ]);
  assert.equal(JSON.stringify(entries), before);
});
test("old profiles validate and malformed new fields never overwrite the workspace", () => {
  const old = empty(),
    fresh = initial(now);
  assert.equal(validate(old), old);
  const bad = [
    { habits: [{ ...routine, log: { "2028-02-30": 2 } }] },
    {
      habits: [
        { ...routine, rules: [{ from: monday, days: [1, 1], goal: 1 }] },
      ],
    },
    { allocations: { "2027-02": [{ name: "Food", limit: 0 }] } },
    {
      allocations: {
        "2027-02": [
          { name: "Food", limit: 100 },
          { name: "food", limit: 200 },
        ],
      },
    },
    { weekRules: { ...rule, buffer: -10 } },
    { home: { ...fresh.home, scene: "unknown" } },
  ];
  for (const patch of bad) assert.throws(() => validate({ ...old, ...patch }));
});
