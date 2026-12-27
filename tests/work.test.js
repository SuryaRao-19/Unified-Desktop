import test from "node:test";
import assert from "node:assert/strict";
import {
  empty,
  validate,
  initial,
  date,
  key,
  reminders,
} from "../src/model.js";
import {
  freshTask,
  taskPatch,
  filterTasks,
  blockFor,
  removeTasks,
  setTimer,
  secondsLeft,
  toggleTimer,
  finishTimer,
  nextDue,
} from "../src/work.js";
import {
  metrics,
  samples,
  position,
  advance,
  seasonCounts,
  progress,
  viewingStats,
  filterLibrary,
  saveTitle,
} from "../src/library.js";
const today = "2028-01-31";
const task = {
  ...freshTask(today, "Design"),
  title: "Prototype",
  steps: [{ title: "Hand off", done: true }],
  repeat: "Monthly",
};
test("legacy profile stays free of workspace examples, new profile passes round trip", () => {
  const legacy = validate(empty());
  assert.equal(legacy.home, undefined);
  assert.equal(legacy.tasks, undefined);
  const data = initial(date(today));
  assert.deepEqual(validate(JSON.parse(JSON.stringify(data))), data);
  assert.equal(data.home.startup, "Dashboard");
});
test("repeat series resets steps, clamps dates and only creates one successor per occurrence", () => {
  const data = { ...empty(), tasks: [task] };
  const completed = taskPatch(data, { ...task, status: "Done" }, today);
  const [next, done] = completed.tasks;
  assert.equal(next.due, "2028-02-29");
  assert.equal(next.steps[0].done, false);
  assert.equal(done.doneOn, today);
  const reopened = taskPatch(completed, { ...done, status: "To do" }, today);
  const result = taskPatch(
    reopened,
    { ...reopened.tasks[1], status: "Done" },
    today,
  );
  assert.equal(result.tasks.length, 2);
  assert.equal(nextDue({ ...task, repeat: "Weekly" }, today), "2028-02-07");
  assert.equal(
    nextDue({ ...task, repeat: "Daily", due: "" }, today),
    "2028-02-01",
  );
});
test("filtering finds project steps, overdue work and the next week without undated tasks", () => {
  const data = [
    task,
    { ...task, title: "Older", due: "2028-01-20" },
    { ...task, due: "" },
    { ...task, due: "2028-02-07" },
  ];
  assert.equal(
    filterTasks(data, {
      today,
      view: "Today",
      query: "hand OFF",
      project: "Design",
    }).length,
    2,
  );
  assert.equal(filterTasks(data, { today, view: "Upcoming" }).length, 1);
  assert.equal(filterTasks(data, { today, view: "Overdue" })[0].title, "Older");
  assert.equal(filterTasks(data, { today, view: "Unscheduled" }).length, 1);
});
test("block title follows the task until customized, completion suppresses reminders, deleting cleans up", () => {
  const focus = setTimer(task.id, 30, Date.now());
  const data = validate({
    ...empty(),
    tasks: [task],
    events: [blockFor(task, today, 600)],
    focus,
  });
  const now = new Date(today + "T09:45:00");
  assert.equal(reminders(data, now, null).length, 1);
  const next = {
    ...data,
    ...taskPatch(data, { ...task, title: "Plan", status: "Done" }, today),
  };
  assert.equal(next.events[0].title, "Plan");
  assert.equal(reminders(next, now, null).length, 0);
  const cleaned = removeTasks(next, [task.id]);
  assert.equal(cleaned.events.length, 0);
  assert.equal(cleaned.focus, null);
  assert.equal(cleaned.tasks.length, 1);
});
test("timer pauses across restart, then logs once on the local end date", () => {
  const now = +new Date(today + "T23:59:30");
  const running = setTimer("", 1, now);
  const paused = toggleTimer(running, now + 20000);
  assert.equal(secondsLeft(paused, now + 120000), 40);
  const data = {
    focus: toggleTimer(JSON.parse(JSON.stringify(paused)), now + 120000),
  };
  assert.equal(finishTimer(data, now + 159000), null);
  const done = finishTimer(data, now + 160000);
  assert.deepEqual(done.focusLog, { "2028-02-01": 1 });
  assert.equal(finishTimer(done, now + 300000), null);
});
test("invalid workspace records, mismatched seasons, web poster URLs and unknown links fail validation", () => {
  const t = samples()[1];
  for (const patch of [
    { tasks: [{ ...task, due: "2027-02-29" }] },
    { tasks: [{ ...task, estimate: 0 }] },
    { focus: setTimer("missing", 25, 0) },
    { home: { name: "", startup: "Else", hidden: [] } },
    { focusLog: { bad: 33 } },
    { titles: [{ ...t, seasons: [8] }] },
    { titles: [{ ...t, poster: "https://example.invalid/poster" }] },
  ])
    assert.throws(() => validate({ ...empty(), ...patch }));
});
test("season boundaries preserve overall progress and movie watch counts", () => {
  assert.equal(seasonCounts("1,0"), null);
  assert.equal(seasonCounts("3,"), null);
  assert.deepEqual(seasonCounts("4, 11,2"), [4, 11, 2]);
  const items = samples();
  const t = items[1];
  assert.equal(position(t), "S1 · E5");
  const next = advance(t);
  assert.equal(position(next), "S2 · E1");
  assert.equal(progress(t, 10).status, "Completed");
  assert.equal(advance(items[3]).status, "Completed");
  assert.equal(metrics(saveTitle({ titles: items }, next).titles).seen, 12);
});
test("library sorting, shelves and watch time cover tagged titles without estimating missing runtimes", () => {
  const items = samples();
  assert.equal(
    filterLibrary(items, { shelf: "After dark", favorites: true })[0].name,
    "Daybreak",
  );
  assert.equal(
    filterLibrary(items, { query: "signal" })[0].name,
    "The Last Platform",
  );
  assert.equal(
    filterLibrary(items, { sort: "Top rated" })[0].name,
    "Paper Skies",
  );
  assert.equal(
    viewingStats(metrics(items).watched).time,
    105 + 46 * 4 + 24 * 7,
  );
});
import { recordViewing } from "../src/library.js";
test("history records a multi-season advance without backdating existing progress", () => {
  const data = { ...empty(), titles: samples() },
    t = data.titles[1];
  const patch = recordViewing(data, progress(t, 7), today);
  assert.equal(patch.viewings[0].label, "S1 · E5 – S2 · E2");
  assert.equal(patch.viewings[0].minutes, 138);
  validate({ ...data, ...patch });
  assert.throws(() =>
    validate({ ...data, viewings: [{ ...patch.viewings[0], day: "invalid" }] }),
  );
  assert.equal(
    recordViewing(data, { ...t, favorite: true }, today).viewings,
    undefined,
  );
});
