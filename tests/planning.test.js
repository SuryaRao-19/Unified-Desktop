import test from "node:test";
import assert from "node:assert/strict";
import {
  date,
  add,
  days,
  schedule,
  validate,
  empty,
  key,
} from "../src/model.js";
import {
  available,
  calendarFile,
  overlap,
  parseQuick,
  periodText,
  portions,
  suggest,
} from "../src/planning.js";
const dec = date("2026-12-31"),
  jan = add(dec, 1);
const base = {
  id: "work",
  type: "Work",
  date: key(dec),
  title: "Midnight",
  notes: "",
  start: 1380,
  end: 1500,
  alert: 15,
  repeat: "Never",
};

test("overnight display resolves the same occurrence on both sides of the year boundary", () => {
  const before = portions([base], dec),
    after = portions([base], jan);
  assert.equal(before[0].end, 1440);
  assert.equal(after[0].start, 0);
  assert.equal(after[0].end, 60);
  assert.deepEqual(before[0].original, after[0].original);
  assert.equal(periodText(base), "11 PM – 1 AM (+1 day)");
  assert.equal(schedule([base], jan).length, 0);
  validate({ ...empty(), events: [base] });
  assert.throws(() =>
    validate({ ...empty(), events: [{ ...base, end: 3000 }] }),
  );
});
test("finite recurring series ends inclusively, including overnight continuation", () => {
  const event = { ...base, repeat: "Daily", until: key(jan) };
  assert.equal(schedule([event], jan).length, 1);
  assert.equal(schedule([event], add(jan, 1)).length, 0);
  assert.equal(portions([event], add(jan, 1)).length, 1);
  assert.throws(() =>
    validate({ ...empty(), events: [{ ...event, until: "2025-12-31" }] }),
  );
});
test("overlap checks both sides of midnight and ignores adjacent appointments", () => {
  const early = { ...base, id: "early", date: key(jan), start: 30, end: 90 };
  assert.equal(overlap([early], base).length, 1);
  assert.equal(overlap([base], early).length, 1);
  assert.equal(overlap([base], { ...early, start: 60 }).length, 0);
  assert.equal(overlap([base], base).length, 0);
});
test("free intervals cover the union of meetings and skip all-day labels", () => {
  const blocks = [
    [0, 1440],
    [480, 560],
    [540, 620],
    [700, 770],
    [700, 810],
    [990, 1120],
  ].map(([start, end], i) => ({
    ...base,
    id: "" + i,
    start,
    end,
    allDay: i === 0,
  }));
  assert.deepEqual(available(blocks, dec, 60), [
    { start: 620, end: 700 },
    { start: 810, end: 990 },
  ]);
  assert.deepEqual(available(blocks, dec, 120), [{ start: 810, end: 990 }]);
  assert.equal(suggest([], dec, 60, dec, false).length, 5);
  assert.equal(suggest([], dec, 60, dec, true)[0].start, 735);
});
test("quick add handles noon, midnight, weekday, invalid dates and time-only syntax", () => {
  const input = (s) => parseQuick(s, dec, dec);
  assert.deepEqual(input("Plan tomorrow at 12am for 45m"), {
    title: "Plan",
    date: key(jan),
    start: 0,
    end: 45,
    allDay: false,
  });
  assert.equal(input("Work Friday at 12pm").start, 720);
  assert.equal(input("Study next Friday at 4pm for 90 min").end, 1050);
  assert.equal(input("Trip tomorrow all day").allDay, true);
  assert.equal(input("Stretch 18:30").date, key(dec));
  for (const text of [
    "Rest 2027-02-29 at 09:00",
    "Tea 42:21",
    "Call at 13pm",
    "No time",
    "Room 46",
    "Study 3pm for 0 min",
  ])
    assert.equal(input(text), null);
});
test("calendar export snapshots visible occurrences with escaped, folded UTF-8 text", () => {
  const all = {
    ...base,
    id: "day",
    allDay: true,
    start: 0,
    end: 1440,
    title: "A, B; C",
    notes: "x\ny" + "🌷".repeat(40),
  };
  const file = calendarFile([base, all], days(dec, 2), dec);
  assert.match(file, /DTEND:20270101T010000/);
  assert.match(file, /DTEND;VALUE=DATE:20270101/);
  assert(file.includes("SUMMARY:A\\, B\\; C"));
  assert(file.includes("DESCRIPTION:x\\ny"));
  assert(file.split("\r\n").every((s) => Buffer.byteLength(s) <= 75));
  assert.equal(file.match(/BEGIN:VEVENT/g).length, 2);
});
import { dailyPlan, durationText } from "../src/planning.js";
test("day plan counts overlapping time once and excludes all-day labels", () => {
  const plan = dailyPlan(
    [
      base,
      { ...base, id: "extra", start: 1350, end: 1420 },
      { ...base, id: "day", start: 0, end: 1440, allDay: true },
    ],
    dec,
  );
  assert.equal(plan.minutes, 90);
  assert.equal(plan.doubleBooked, true);
  assert.equal(durationText(plan.minutes), "1h 30m");
  assert.equal(plan.labels.length, 1);
  assert.equal(dailyPlan([base], jan).minutes, 60);
});
