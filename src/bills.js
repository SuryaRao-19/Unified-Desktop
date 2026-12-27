import { add, date, key, month } from "./model.js";
import { overview } from "./ledger.js";
export const cycles = ["Monthly", "Weekly", "Yearly"];
export function validBill(b, isDate) {
  return (
    [b.label, b.category, b.payment].every(
      (v) => typeof v === "string" && v.trim(),
    ) &&
    cycles.includes(b.cycle) &&
    isDate(b.due) &&
    Number.isSafeInteger(b.amount) &&
    b.amount > 0 &&
    Number.isInteger(b.anchor) &&
    b.anchor >= 1 &&
    b.anchor <= 31 &&
    typeof b.paused === "boolean"
  );
}
export function advanceBill(b) {
  const d = date(b.due);
  if (b.cycle === "Weekly") return { ...b, due: key(add(d, 7)) };
  const next = month(d, b.cycle === "Yearly" ? 12 : 1);
  next.setDate(
    Math.min(
      b.anchor,
      new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate(),
    ),
  );
  return { ...b, due: key(next) };
}
export function settle(bills, rows, id, due, paidOn) {
  const b = bills.find((x) => x.id === id);
  if (!b || b.paused || b.due !== due)
    throw Error("This bill has changed. Review its next due date.");
  const { label, category, payment, amount } = b;
  const entry = {
    id: crypto.randomUUID(),
    label,
    category,
    payment,
    amount,
    date: paidOn,
    kind: "Expense",
  };
  return {
    bills: bills.map((x) => (x === b ? advanceBill(b) : x)),
    rows: [...rows, entry],
  };
}
export function insights(rows, bills, period) {
  const start = date(period + "-01");
  const previous = key(month(start, -1)).slice(0, 7);
  const stats = (m) => overview(rows.filter((r) => r.date.startsWith(m)));
  const current = stats(period),
    last = stats(previous);
  let committed = 0,
    installments = 0;
  for (let b of bills) {
    if (b.paused || b.due.slice(0, 7) > period) continue;
    if (b.due.slice(0, 7) < period) {
      const from = date(b.due);
      if (b.cycle === "Weekly") {
        const days =
          (Date.UTC(start.getFullYear(), start.getMonth(), 1) -
            Date.UTC(from.getFullYear(), from.getMonth(), from.getDate())) /
          86400000;
        b = { ...b, due: key(add(from, 7 * Math.ceil(days / 7))) };
      } else {
        if (b.cycle === "Yearly" && start.getMonth() !== from.getMonth())
          continue;
        b = advanceBill({
          ...b,
          due: key(month(start, b.cycle === "Monthly" ? -1 : -12)),
        });
      }
    }
    while (b.due.startsWith(period)) {
      committed += b.amount;
      installments++;
      b = advanceBill(b);
    }
  }
  return {
    current,
    last,
    committed,
    installments,
    delta: current.spent - last.spent,
    savings: current.income
      ? Math.round((current.balance * 100) / current.income)
      : null,
  };
}
