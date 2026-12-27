import test from "node:test";
import assert from "node:assert/strict";
import { initial, validate } from "../src/model.js";
import { finishTimer, setTimer, toggleTimer, freshTask } from "../src/work.js";
import {
  defaultStudio,
  presets,
  availableQueue,
  moveInQueue,
  nextPhase,
  summarizeRecords,
} from "../src/routines.js";
import {
  tagList,
  findNotes,
  newNote,
  purgeNote,
  exportMarkdown,
  taskLines,
  convertLines,
} from "../src/desk.js";
const note = newNote({
  title: "Studio",
  tags: "Calm, #CALM, field",
  body: "- [ ] One\n- [x] Two\n* [ ] Three",
});
const old = initial();
const studio = defaultStudio();
const cycle = { ...presets[0], round: 1, break: false };
const timer = { ...setTimer("", 25, 1000), cycle };
test("Existing workspaces and new profiles round trip", () => {
  for (const d of [old, { ...old, notes: [note], studio, focus: timer }]) {
    const copy = JSON.parse(JSON.stringify(d));
    assert.deepEqual(validate(copy), copy);
  }
});
test("Reject duplicate notes, invalid timestamps, oversized text and broken links", () => {
  for (const notes of [
    [note, note],
    ...[
      { updated: -1 },
      { body: "a".repeat(100001) },
      { links: ["missing"] },
      { links: [note.id] },
      { color: "url(test)" },
    ].map((p) => [{ ...note, ...p }]),
  ])
    assert.throws(() => validate({ ...old, notes }));
});
test("Find tags as tokens, hide trash and prioritize pins", () => {
  const pinned = newNote({ pinned: true }),
    trash = newNote({ trashed: true });
  assert.deepEqual(tagList(note.tags), ["calm", "field"]);
  assert.deepEqual(findNotes([note, pinned, trash]), [pinned, note]);
  assert.deepEqual(findNotes([note, pinned], { q: "studio #field" }), [note]);
  assert.deepEqual(findNotes([note], { q: "#fie" }), []);
  assert.deepEqual(findNotes([note, trash], { scope: "Trash" }), [trash]);
});
test("Purging only removes trashed notes and their references", () => {
  const n = newNote({ links: [note.id] });
  assert.deepEqual(purgeNote([n, note], note.id), [n, note]);
  assert.deepEqual(purgeNote([n, { ...note, trashed: true }], note.id), [
    { ...n, links: [] },
  ]);
});
test("Checklist conversion preserves unselected and completed items", () => {
  const r = convertLines(note, [2], "Writing", "2026-12-23", freshTask);
  assert.equal(r.added[0].project, "Writing");
  assert.equal(r.added[0].title, "Three");
  assert.deepEqual(taskLines(r.note), [{ index: 0, title: "One" }]);
  assert.match(exportMarkdown(r.note), /^# Studio\n\n#calm #field/);
  assert.throws(() => convertLines(r.note, [2], "", "", freshTask));
});
test("Reject invalid routine ranges and preset name conflicts", () => {
  for (const patch of [
    { goal: 0 },
    { queue: ["a", "a"] },
    { last: "Unknown" },
    { routines: [presets[0]] },
    { routines: [{ ...presets[0], name: "own", rest: 61 }] },
  ])
    assert.throws(() => validate({ ...old, studio: { ...studio, ...patch } }));
});
test("Reject broken interval snapshots", () => {
  for (const patch of [
    { round: 5 },
    { round: 0 },
    { round: 4, break: true, rest: 25 },
    { work: 26 },
  ])
    assert.throws(() =>
      validate({ ...old, focus: { ...timer, cycle: { ...cycle, ...patch } } }),
    );
});
test("Order the queue without mutating it or including stale tasks", () => {
  const ids = ["x", "y", "z"],
    queue = moveInQueue(ids, "z", -1);
  assert.deepEqual(queue, ["x", "z", "y"]);
  assert.deepEqual(ids, ["x", "y", "z"]);
  assert.deepEqual(
    availableQueue({
      studio: { queue },
      tasks: [{ id: "x", status: "Done" }, { id: "y" }],
    }),
    [{ id: "y" }],
  );
});
test("Pause and resume do not count elapsed idle time", () => {
  const paused = toggleTimer(timer, 61000);
  assert.equal(paused.remaining, 1440);
  assert.equal(finishTimer({ focus: paused }, 1e7), null);
  assert.equal(toggleTimer(paused, 1e7).ends, 1e7 + 1440000);
});
test("Late finish records only work and queues a paused break", () => {
  const done = finishTimer({ focus: timer }, 1e7);
  assert.equal(done.focus.ends, 0);
  assert.equal(done.focus.remaining, 300);
  assert.equal(done.focusRecords[0].ends, timer.ends);
  const next = finishTimer(
    { ...done, focus: toggleTimer(done.focus, 1e7) },
    2e7,
  );
  assert.equal(next.focus.cycle.round, 2);
  assert.equal(next.focusLog, undefined);
  assert.equal(next.focusRecords, undefined);
});
test("No trailing break for final rounds or single timers", () => {
  assert.equal(nextPhase({ ...timer, cycle: { ...cycle, round: 4 } }), null);
  assert.equal(nextPhase(setTimer("", 5, 1000)), null);
});
test("History groups totals by project safely", () => {
  assert.deepEqual(
    summarizeRecords([
      { project: "", minutes: 5 },
      { project: "__proto__", minutes: 10 },
      { project: "", minutes: 7 },
    ]),
    [
      ["Unassigned", 12],
      ["__proto__", 10],
    ],
  );
});
