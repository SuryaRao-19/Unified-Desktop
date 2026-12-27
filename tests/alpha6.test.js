import test from "node:test";
import assert from "node:assert/strict";
import { empty, validate, date } from "../src/model.js";
import { calendarFile } from "../src/planning.js";
import { advanceBill, settle, insights } from "../src/bills.js";
import { previewCalendar, applyCalendar } from "../src/ical.js";
const bill = {
  id: "rent",
  label: "Rent",
  payment: "UPI",
  category: "Bills",
  amount: 30000,
  cycle: "Monthly",
  due: "2028-01-31",
  anchor: 31,
  paused: false,
};
test("monthly and annual payments retain the preferred day", () => {
  const next = advanceBill(bill);
  assert.equal(next.due, "2028-02-29");
  assert.equal(advanceBill(next).due, "2028-03-31");
  let year = { ...next, anchor: 29, cycle: "Yearly" };
  for (let i = 0; i < 4; i++) year = advanceBill(year);
  assert.equal(year.due, "2032-02-29");
});
test("payment commits exactly once and rejects stale or paused schedules", () => {
  const result = settle([bill], [], bill.id, bill.due, "2028-02-01");
  validate({ ...empty(), ...result });
  assert.equal(result.rows[0].amount, 30000);
  assert.throws(() =>
    settle(result.bills, result.rows, bill.id, bill.due, bill.due),
  );
  assert.throws(() =>
    settle([{ ...bill, paused: true }], [], bill.id, bill.due, bill.due),
  );
  assert.throws(() =>
    validate({ ...empty(), bills: [{ ...bill, amount: -1 }] }),
  );
});
test("monthly cash flow separates commitments, refunds and income", () => {
  const stats = insights(
    [
      { date: "2028-02-10", amount: 1000, kind: "Income" },
      { date: "2028-02-03", amount: 500 },
      { date: "2028-02-04", amount: -50 },
      { date: "2028-01-15", amount: 300 },
    ],
    [bill, { ...bill, paused: true }, { ...bill, cycle: "Weekly" }],
    "2028-02",
  );
  assert.equal(stats.installments, 5);
  assert.equal(stats.committed, 150000);
  assert.equal(stats.delta, 150);
  assert.equal(stats.savings, 55);
});
test("local calendar transfer retains overnight times, escaped text and all-day labels", () => {
  const event = {
    id: "a",
    title: "Study, plan",
    notes: "Room A\nbring pens",
    date: bill.due,
    type: "Work",
    alert: -1,
    start: 1380,
    end: 1500,
    repeat: "Never",
  };
  const source = calendarFile(
    [event, { ...event, id: "b", allDay: true, start: 0, end: 1440 }],
    [date(bill.due)],
  );
  const { changes } = previewCalendar(source, []);
  const events = applyCalendar([], changes);
  assert.equal(events.length, 2);
  validate({ ...empty(), events });
  assert.equal(events.find((e) => !e.allDay).end, 1500);
  assert.equal(events[0].notes, event.notes);
  assert.equal(previewCalendar(source, events).duplicates, 2);
  const update = previewCalendar(source.replace("Study", "Work"), events);
  assert.equal(update.changes.length, 1);
  assert.equal(applyCalendar(events, update.changes).length, 2);
});
test("unsupported recurring dates and named zones are skipped", () => {
  const item = (other) =>
    "BEGIN:VEVENT\nSUMMARY:Appointment\nDTSTART" +
    other +
    "\nDTEND:20281212T100000\nEND:VEVENT\n";
  const ics =
    "BEGIN:VCALENDAR\n" +
    item(";TZID=Europe/Paris:20281212T090000") +
    item(":20281212T090000\nRRULE:FREQ=DAILY") +
    "END:VCALENDAR";
  assert.equal(previewCalendar(ics, []).skipped, 2);
});
