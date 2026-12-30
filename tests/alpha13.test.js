import { test } from "node:test";
import assert from "node:assert/strict";
import { initial, add, key, date, validate, empty } from "../src/model.js";
import {
  projectInfo,
  projectPatch,
  progress,
  rollOptions,
  rollPatch,
  weekData,
  weekCSV,
} from "../src/projects.js";
import { freshTask } from "../src/work.js";
import { defaultWeek, propose, verifyPlan } from "../src/week.js";
import { newHabit } from "../src/habits.js";
const stamp = "2026-12-23";
const seed = () => ({
  ...initial(date(stamp)),
  events: [
    {
      id: "ev-1",
      date: stamp,
      start: 540,
      end: 600,
      title: "Morning run",
      type: "Personal",
      repeat: "Never",
      alert: -1,
      notes: "",
    },
  ],
  tasks: [
    {
      ...freshTask(stamp, "Studio"),
      id: "t-0",
      title: "Review the design brief",
      priority: "High",
      status: "In progress",
      steps: [
        { title: "Gather references", done: true },
        { title: "Outline next steps", done: false },
      ],
    },
    {
      ...freshTask(stamp, "Study"),
      id: "t-1",
      title: "Prepare for the DBMS exam",
      estimate: 45,
    },
    {
      ...freshTask(stamp, "Personal"),
      id: "t-2",
      title: "Pick up groceries",
      priority: "Low",
      estimate: 20,
    },
    {
      ...freshTask(stamp, "Personal"),
      id: "t-3",
      title: "Morning walk",
      priority: "Low",
      estimate: 20,
      status: "Done",
      doneOn: stamp,
    },
    {
      ...freshTask(key(add(date(stamp), 1)), "Studio"),
      id: "t-4",
      title: "Send project update",
      estimate: 15,
    },
  ],
});
test("Older projects are derived from task names without a profile rewrite", () => {
  const d = seed(),
    old = JSON.stringify(d);
  assert.deepEqual(
    projectInfo(d).map((p) => p.name),
    ["Personal", "Studio", "Study"],
  );
  assert.equal(JSON.stringify(d), old);
  assert.equal(progress(d, projectInfo(d)[0], stamp).percent, 50);
});
test("Project renaming preserves task identity, focus and calendar associations", () => {
  const d = seed(),
    p = projectInfo(d).find((p) => p.name === "Studio");
  const task = d.tasks.find((t) => t.project === p.name);
  const next = { ...d, ...projectPatch(d, { ...p, name: "Workshop" }, p.name) };
  assert.equal(next.tasks.find((t) => t.id === task.id).project, "Workshop");
  assert.equal(next.events, d.events);
  assert.equal(next.focus, d.focus);
  assert.doesNotThrow(() => validate(next));
  assert.throws(() => projectPatch(d, { ...p, name: "study" }, p.name));
});
test("Project metadata round trips and corrupt milestones are rejected", () => {
  const d = seed(),
    p = projectInfo(d)[0];
  const mark = { id: "1", title: "Publish", date: stamp, done: false };
  const profile = {
    ...d,
    projects: [{ ...p, pinned: true, milestones: [mark] }],
  };
  assert.deepEqual(validate(JSON.parse(JSON.stringify(profile))), profile);
  for (const m of [
    { ...mark, date: "2026-02-29" },
    { ...mark, done: 1 },
    { ...mark, title: " " },
    null,
  ]) {
    assert.throws(() =>
      validate({ ...d, projects: [{ ...p, milestones: [m] }] }),
    );
  }
  assert.throws(() => validate({ ...d, projects: [p, p] }));
  assert.throws(() =>
    validate({ ...d, projects: [{ ...p, color: "url(x)" }] }),
  );
});
test("A pinned project sorts first and archiving leaves task status intact", () => {
  const d = seed(),
    p = projectInfo(d).at(-1);
  Object.assign(d, projectPatch(d, { ...p, pinned: true, archived: true }));
  assert.equal(projectInfo(d)[0].name, p.name);
  assert.equal(progress(d, p, stamp).open.length, 1);
});
test("Project planning ignores existing blocks and completed tasks", () => {
  const d = seed(),
    p = projectInfo(d)[0],
    now = date(stamp);
  const q = progress(d, p, stamp);
  const { blocks } = propose(d.events, q.unplanned, stamp, defaultWeek, now);
  assert.equal(blocks.length, 1);
  assert.ok(verifyPlan(d, blocks, stamp, defaultWeek, now));
  d.events.push(...blocks);
  assert.equal(progress(d, p, stamp).unplanned.length, 0);
  assert.ok(!verifyPlan(d, blocks, stamp, defaultWeek, now));
});
test("Weekly totals merge overlaps and clip overnight events at Monday", () => {
  const d = seed();
  const example = d.events[0];
  d.events = [
    { ...example, date: "2026-12-20", start: 1410, end: 1500 },
    { ...example, id: "second", date: "2026-12-21", start: 30, end: 90 },
  ];
  const r = weekData(d, date(stamp));
  assert.equal(r.start, "2026-12-21");
  assert.equal(r.end, "2026-12-27");
  assert.equal(r.week[0].booked, 90);
  assert.equal(r.week[0].plan.doubleBooked, true);
  assert.equal(r.totals.booked, 90);
});
test("Weekly totals include actual completions, focus, refunds, viewing counts and habit goals", () => {
  const d = seed(),
    habit = newHabit(stamp);
  habit.log[stamp] = 2;
  d.habits = [habit];
  d.focusLog = { [stamp]: 35, "2026-12-28": 120 };
  d.rows = [
    { date: stamp, amount: 1234 },
    { date: stamp, amount: -100 },
    { date: stamp, kind: "Income", amount: 12000 },
  ];
  d.viewings = [{ day: stamp, count: 2, name: "Private video title" }];
  const r = weekData(d, date(stamp));
  assert.equal(r.totals.completed, 1);
  assert.equal(r.totals.focus, 35);
  assert.equal(r.totals.spent, 1134);
  assert.equal(r.totals.income, 12000);
  assert.equal(r.totals.watched, 2);
  assert.equal(r.totals.checked, 1);
  const safe = weekCSV(r, false);
  assert.doesNotMatch(safe, /11\.34|120\.00|Private video|Morning walk/);
  assert.equal(safe.split("\r\n").length, 8);
  assert.match(weekCSV(r, true), /11\.34,120\.00/);
});
test("Rollover changes only checked deadlines and rejects stale selections", () => {
  const d = seed(),
    end = "2026-12-27";
  const [first] = rollOptions(d, end);
  const patch = rollPatch(d, end, [first.id], "2027-01-03");
  assert.deepEqual(Object.keys(patch), ["tasks"]);
  assert.equal(patch.tasks.find((t) => t.id === first.id).due, "2027-01-03");
  assert.equal(patch.tasks.filter((t) => !d.tasks.includes(t)).length, 1);
  for (const bad of ["2026-12-27", "2027-01-04", ""])
    assert.throws(() => rollPatch(d, end, [first.id], bad));
  assert.throws(() =>
    rollPatch(d, end, [d.tasks.find((t) => t.doneOn).id], "2026-12-28"),
  );
});
test("Zero activity and unassigned tasks survive a year boundary", () => {
  const d = empty();
  d.tasks = [{ ...freshTask(), title: "Test" }];
  assert.equal(projectInfo(d)[0].name, "Inbox");
  const r = weekData(d, date("2027-01-01"));
  assert.equal(r.start, "2026-12-28");
  assert.equal(r.end, "2027-01-03");
  assert.ok(Object.values(r.totals).every((n) => n === 0));
});
import { targetPatch, weekXLSX } from "../src/projects.js";
import Excel from "exceljs";
test("weekly targets are keyed by Monday, constrained and removable", () => {
  const d = seed(),
    goals = { completed: 4, focus: 30, checked: 2 };
  Object.assign(d, targetPatch(d, "2026-12-21", goals));
  assert.doesNotThrow(() => validate(d));
  assert.throws(() => validate({ ...d, ...targetPatch(d, stamp, goals) }));
  assert.throws(() =>
    validate({
      ...d,
      ...targetPatch(d, "2026-12-21", { ...goals, focus: 11000 }),
    }),
  );
  assert.deepEqual(
    targetPatch(d, "2026-12-21", { completed: 0, focus: 0, checked: 0 }),
    { reviewTargets: {} },
  );
});
test("workbook round-trip preserves numeric changes and finance opt-in", async () => {
  const d = seed();
  d.rows = [
    { date: stamp, amount: 1205 },
    { date: "2026-12-16", amount: 1500 },
  ];
  const prior = weekData(d, date("2026-12-16")),
    current = weekData(d, date(stamp));
  for (const finance of [true, false]) {
    const wb = new Excel.Workbook();
    await wb.xlsx.load(
      await weekXLSX(current, prior, finance, { completed: 4 }),
    );
    assert.deepEqual(
      wb.worksheets.map((tab) => tab.name),
      ["Comparison", "2026-12-21", "2026-12-14"],
    );
    const summary = wb.worksheets[0];
    assert.equal(summary.getCell("E2").value, 4);
    assert.equal(summary.rowCount, finance ? 9 : 7);
    assert.equal(wb.worksheets[1].columnCount, finance ? 9 : 7);
    if (finance) {
      assert.equal(summary.getCell("D8").value, -2.95);
      assert.equal(wb.worksheets[1].getCell("H4").value, 12.05);
    }
  }
});
