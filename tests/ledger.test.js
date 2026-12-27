import test from "node:test";
import assert from "node:assert/strict";
import { calculate, parseRows, workbook, loadWorkbook } from "../src/money.js";
import {
  monthBudget,
  monthlyHistory,
  overview,
  duplicateCount,
  delimited,
  exportCSV,
} from "../src/ledger.js";
import { validate, empty } from "../src/model.js";
import {
  blankEntry,
  hasEntry,
  matchesDiary,
  tagsOf,
  words,
} from "../src/diaryTools.js";
const rows = parseRows([
  ["2026-12-26", "Notebook", "Shopping", "UPI", "320.50"],
  ["2026-12-25", "Fruit", "Food", "Card", "189.50"],
  ["2026-12-21", "Refund", "Shopping", "UPI", "-20"],
  ["2026-12-01", "Salary", "Salary", "Transfer", "25000", "Income"],
]);
test("spending, income, refunds and net balance reconcile", () => {
  const summary = overview(rows);
  assert.equal(summary.income, 2500000);
  assert.equal(summary.spent, 49000);
  assert.equal(summary.balance, 2451000);
  assert.equal(summary.count, 3);
  assert.deepEqual(summary.categories, [
    ["Shopping", 30050],
    ["Food", 18950],
  ]);
  assert.equal(calculate('=SUMIF(F:F,"Expense",E:E)', rows), 49000);
  assert.equal(calculate('=SUMIF(F:F,"Income",E:E)', rows), 2500000);
  assert.equal(calculate('=SUMIF(C:C,"Shopping",E:E)', rows), 30050);
});
test("monthly history handles December through January and budget overruns", () => {
  const history = monthlyHistory(rows, "2027-01");
  assert.deepEqual(
    history.map((h) => h.label),
    ["Aug", "Sep", "Oct", "Nov", "Dec", "Jan"],
  );
  assert.equal(history.at(-2).spent, 49000);
  assert.equal(history.at(-1).spent, 0);
  assert.deepEqual(monthBudget(12000, 10000), {
    ratio: 100,
    percent: 120,
    remaining: -2000,
  });
  assert.equal(monthBudget(100, 0), null);
  assert.equal(monthBudget(-500, 10000).ratio, 0);
});
test("CSV handles quotes, comma, line breaks, returns fixed precision and protects formula-like fields", () => {
  const text = exportCSV([
    { ...rows[0], label: 'Two, "quoted"\nlines' },
    rows[3],
  ]);
  const restored = delimited(text);
  assert.equal(restored[0].label, 'Two, "quoted"\nlines');
  assert.equal(restored[0].amount, 32050);
  assert.equal(restored[1].kind, "Income");
  assert.equal(
    delimited(exportCSV([{ ...rows[0], label: "=SUM(1,2)" }]))[0].label,
    "'=SUM(1,2)",
  );
  assert.throws(() => delimited('2026-02-15,"Foo,Food,UPI,1'));
  assert.throws(() =>
    delimited("Date,Category,Description,Payment,Amount\n2026-12-04,B,B,B,12"),
  );
  assert.throws(() => delimited("2026-12-04,B,B,B,12,Other"));
});
test("XLSX retains transaction kind and expense identity independently of generated IDs", async () => {
  const restored = await loadWorkbook(new Blob([await workbook(rows)]));
  assert.equal(duplicateCount(rows, restored), rows.length);
  assert.equal(duplicateCount([], [rows[0], rows[0]]), 1);
  assert.deepEqual(overview(restored), overview(rows));
});
test("legacy profiles, limits and transaction kinds are validated", () => {
  const legacy = { ...rows[0] };
  delete legacy.kind;
  const data = validate({ ...empty(), rows: [legacy] });
  assert.equal(overview(data.rows).spent, 32050);
  assert.throws(() => validate({ ...empty(), budgets: { "2026-13": 1234 } }));
  assert.throws(() => validate({ ...empty(), budgets: { "2026-01": 0 } }));
  assert.throws(() =>
    validate({ ...empty(), rows: [{ ...rows[2], kind: "Income" }] }),
  );
  assert.throws(() =>
    validate({ ...empty(), rows: [{ ...legacy, kind: "Unknown" }] }),
  );
});
test("private search combines exact tags and free text, including older entries", () => {
  const entries = {
    "2026-12-01": { text: "old style text", mood: "Okay" },
    "2026-12-02": {
      ...blankEntry(),
      title: "Sunrise",
      favorite: true,
      tags: "trail, #hike, trail",
    },
  };
  assert.equal(hasEntry(blankEntry()), false);
  assert.deepEqual(tagsOf(entries["2026-12-02"]), ["trail", "hike"]);
  assert.deepEqual(matchesDiary(entries, "SUN #hike", true), ["2026-12-02"]);
  assert.deepEqual(matchesDiary(entries, "old"), ["2026-12-01"]);
  assert.deepEqual(matchesDiary(entries, "#tra"), []);
  assert.equal(words("## One two\n- three!"), 3);
});
