import test from "node:test";
import assert from "node:assert/strict";
import {
  key,
  date,
  days,
  add,
  month,
  monday,
  schedule,
  layout,
  change,
  initial,
  validate,
  empty,
  occurs,
} from "../src/model.js";
import { samples, metrics } from "../src/library.js";
import {
  money,
  amount,
  parseRows,
  workbook,
  loadWorkbook,
} from "../src/money.js";
import { createVault, openVault, seal } from "../src/crypto.js";
const exam = {
  id: "abc",
  title: "Exam",
  type: "Exam",
  start: 540,
  end: 600,
  date: "2026-12-26",
  repeat: "Weekly",
  notes: "",
  alert: 15,
};
test("Monday week crosses a year boundary", () => {
  assert.deepEqual(days(monday(date("2027-01-01")), 7).map(key), [
    "2026-12-28",
    "2026-12-29",
    "2026-12-30",
    "2026-12-31",
    "2027-01-01",
    "2027-01-02",
    "2027-01-03",
  ]);
});
test("month steps clamp to the last day, including leap years", () => {
  assert.equal(key(month(date("2028-03-31"), -1)), "2028-02-29");
  assert.equal(key(month(date("2026-01-31"), 1)), "2026-02-28");
});
test("date operations keep local calendar days across DST", () => {
  assert.equal(key(add(date("2026-03-08"), 1)), "2026-03-09");
  assert.equal(key(add(date("2026-11-01"), 1)), "2026-11-02");
});
test("recurrence begins on start date and observes the selected cadence", () => {
  assert(!occurs(exam, date("2026-12-19")));
  assert(occurs(exam, date("2027-01-02")));
  assert(!occurs(exam, date("2027-01-03")));
  assert(occurs({ ...exam, repeat: "Monthly" }, date("2027-01-26")));
  assert(!occurs({ ...exam, repeat: "Weekdays" }, date("2027-01-02")));
});
test("rescheduling a single exam does not move the next one", () => {
  const occurrence = schedule([exam], date("2027-01-02"))[0];
  const result = change(
    [exam],
    occurrence,
    { ...exam, date: "2027-01-03" },
    true,
  );
  assert.equal(schedule(result, date("2027-01-02")).length, 0);
  assert.equal(schedule(result, date("2027-01-03")).length, 1);
  assert.equal(schedule(result, date("2027-01-09"))[0].id, exam.id);
  assert.equal(schedule(result, date("2027-01-10")).length, 0);
  assert.equal(schedule([exam], date("2027-01-02")).length, 1);
});
test("overlapping events use separate lanes and adjoining events use full width", () => {
  const events = [
    [0, 60],
    [20, 40],
    [30, 60],
    [40, 50],
    [60, 90],
  ].map(([start, end]) => ({ start, end }));
  assert.deepEqual(
    layout(events).map((e) => [e.lane, e.columns]),
    [
      [0, 3],
      [1, 3],
      [2, 3],
      [1, 3],
      [0, 1],
    ],
  );
});
test("profile round trip and invalid calendar rejection", () => {
  const data = initial();
  data.titles = samples();
  assert.deepEqual(validate(JSON.parse(JSON.stringify(data))), data);
  assert.throws(() => validate({ ...empty(), events: [exam, exam] }));
  assert.throws(() =>
    validate({ ...empty(), events: [{ ...exam, end: 400 }] }),
  );
});
test("WatchVault excludes unrated titles and movies from episode counts", () => {
  const m = metrics(samples());
  assert.deepEqual(
    [m.watched.length, m.queue.length, m.favorites, m.total, m.seen, m.average],
    [3, 3, 2, 22, 11, "8.0"],
  );
  assert.deepEqual(m.byFormat, { Movie: 2, Series: 2, Anime: 2 });
  assert.deepEqual(m.byPriority, { High: 1, Medium: 1, Low: 1 });
  assert.equal(metrics([]).average, "—");
});
test("expense values use paise and reject malformed numbers", () => {
  assert.equal(amount("12.1"), 1210);
  assert.equal(amount("-0.05"), -5);
  assert.throws(() => amount("9.888"));
  assert.throws(() => amount("1e3"));
  assert.throws(() => parseRows([["2026-02-31", "No date", "", "", "15"]]));
});
test("Excel round trip preserves amounts and treats a formula-like description as text", async () => {
  const rows = parseRows(
    [250, 1500, 2450].map((n) => ["2026-12-26", "=1+1", "Food", "UPI", n]),
  );
  const bytes = await workbook(rows);
  const restored = await loadWorkbook(new Blob([bytes]));
  assert.equal(
    restored.reduce((s, r) => s + r.amount, 0),
    420000,
  );
  assert.deepEqual(
    restored.map((r) => r.label),
    ["=1+1", "=1+1", "=1+1"],
  );
});
test("encrypted diary round trip, unique nonces, wrong password and modified data rejection", async () => {
  const pass = "synthetic password test",
    entries = {
      "2026-12-26": { text: "UNIQUE DIARY PHRASE 🌸", mood: "Good" },
    };
  const { key, record } = await createVault(pass);
  const next = { ...record, ...(await seal(key, entries)) };
  assert.notEqual(next.iv, record.iv);
  assert(!JSON.stringify(next).includes("UNIQUE DIARY"));
  assert(!JSON.stringify(next).includes("2026-12-26"));
  assert.deepEqual((await openVault(next, pass)).entries, entries);
  await assert.rejects(() => openVault(next, "incorrect password"));
  await assert.rejects(() =>
    openVault({ ...next, ciphertext: next.ciphertext.slice(4) }, pass),
  );
});
import { reminders } from "../src/model.js";
test("class alert pause does not suppress an exam and canceled events have no reminder", () => {
  const data = {
    ...empty(),
    events: [exam, { ...exam, id: "class", type: "Class" }],
  };
  const now = new Date("2026-12-26T08:45");
  assert.equal(reminders(data, now).length, 2);
  data.prefs.classes = false;
  assert.deepEqual(
    reminders(data, now).map((r) => r.body),
    ["Exam · 9 AM"],
  );
  data.events[0] = { ...exam, skip: [exam.date] };
  assert.equal(reminders(data, now).length, 0);
});
test("brief sleep catches a missed reminder before the event but not after it", () => {
  const data = { ...empty(), events: [exam] };
  const last = Math.floor(+new Date("2026-12-26T08:43") / 60000);
  assert.equal(reminders(data, new Date("2026-12-26T08:48"), last).length, 1);
  assert.equal(reminders(data, new Date("2026-12-26T09:05"), last).length, 0);
});
test("reject malformed backup preferences, amounts and viewing data", () => {
  assert.throws(() => validate({ ...empty(), prefs: {} }));
  assert.throws(() =>
    validate({ ...empty(), titles: [{ ...samples()[1], rating: 45 }] }),
  );
  assert.throws(() =>
    validate({
      ...empty(),
      rows: [
        {
          ...parseRows([["2026-12-26", "Tea", "Food", "UPI", "20"]])[0],
          amount: 1.2,
        },
      ],
    }),
  );
});
import { calculate } from "../src/money.js";
test("expense calculator supports visible ranges and categories", () => {
  const rows = [
    { category: "Food", amount: 25000 },
    { category: "Transport", amount: 150000 },
    { category: "Food", amount: 245000 },
  ];
  assert.equal(calculate("=SUM(E:E)", rows), 420000);
  assert.equal(calculate("=AVERAGE(E1:E2)", rows), 87500);
  assert.equal(calculate('=SUMIF(C:C,"food",E:E)', rows), 270000);
  assert.equal(calculate("=MIN(E:E)", rows), 25000);
  assert.equal(calculate("=MAX(E:E)", rows), 245000);
  assert.throws(() => calculate("=AVERAGE(E3:E9)", rows));
  assert.throws(() => calculate("=OTHER(1)", rows));
});
