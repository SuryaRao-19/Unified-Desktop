import { parseRows, columns } from "./money.js";
import { date, month, key, fmt } from "./model.js";

export const kindOf = (row) => row.kind || "Expense";
export const isIncome = (row) => kindOf(row) === "Income";
export const categoryOf = (row) => row.category || "Other";
export function total(rows) {
  const result = rows.reduce((n, r) => n + BigInt(r.amount), 0n);
  if (!Number.isSafeInteger(Number(result)))
    throw Error("The total is outside the supported range.");
  return Number(result);
}
export function overview(rows) {
  const income = total(rows.filter(isIncome));
  const expenses = rows.filter((r) => !isIncome(r));
  const spent = total(expenses);
  const grouped = new Map();
  for (const r of expenses) {
    const k = categoryOf(r);
    grouped.set(k, (grouped.get(k) || 0) + r.amount);
  }
  const categories = [...grouped.entries()]
    .filter(([, sum]) => sum > 0)
    .sort((a, b) => b[1] - a[1]);
  // Refund-only categories are included in net spending but cannot make a negative chart arc.
  const chartTotal = categories.reduce((n, [, sum]) => n + sum, 0);
  return {
    income,
    spent,
    balance: income - spent,
    categories,
    chartTotal,
    count: expenses.length,
  };
}
export const monthKey = (d) => key(d).slice(0, 7);
export const monthName = (period) =>
  period
    ? fmt(date(period + "-01"), { month: "long", year: "numeric" })
    : "All dates";
export function monthlyHistory(rows, period) {
  const end = period ? date(period + "-01") : new Date();
  return Array.from({ length: 6 }, (_, i) => {
    const d = month(end, i - 5),
      value = monthKey(d);
    return {
      label: fmt(d, { month: "short" }),
      value,
      ...overview(rows.filter((r) => r.date.startsWith(value))),
    };
  });
}
export function monthBudget(spent, limit) {
  if (!limit) return null;
  return {
    ratio: Math.min(100, Math.max(0, (spent / limit) * 100)),
    remaining: limit - spent,
    percent: Math.round((spent / limit) * 100),
  };
}

export function duplicateCount(rows, additions) {
  const signature = (r) =>
    JSON.stringify([
      r.date,
      r.label,
      r.category,
      r.payment,
      r.amount,
      kindOf(r),
    ]);
  const known = new Set(rows.map(signature));
  let n = 0;
  for (const row of additions) {
    const id = signature(row);
    if (known.has(id)) n++;
    known.add(id);
  }
  return n;
}

// Quote CSV fields, protecting leading formula operators when opened in spreadsheet apps.
function csvText(value) {
  let text = String(value);
  if (/^[\s\uFEFF]*[=+@\-]/.test(text) || /^[\r\n\t]/.test(text))
    text = "'" + text;
  return '"' + text.replaceAll('"', '""') + '"';
}
export function exportCSV(rows) {
  return (
    "\ufeff" +
    [
      columns.join(","),
      ...rows.map((r) =>
        [
          r.date,
          csvText(r.label),
          csvText(r.category),
          csvText(r.payment),
          (r.amount / 100).toFixed(2),
          kindOf(r),
        ].join(","),
      ),
    ].join("\r\n") +
    "\r\n"
  );
}
export function delimited(text, delimiter = ",", raw = false) {
  let value = "",
    quoted = false,
    closed = false,
    line = [],
    lines = [];
  const input = text.replace(/^\ufeff/, "").replace(/\r\n?/g, "\n");
  for (let i = 0; i < input.length; i++) {
    const c = input[i];
    if (quoted) {
      if (c !== '"') value += c;
      else if (input[i + 1] === '"') {
        value += '"';
        i++;
      } else {
        quoted = false;
        closed = true;
      }
    } else if (c === delimiter || c === "\n") {
      line.push(value);
      value = "";
      closed = false;
      if (c === "\n") {
        if (line.some((v) => v.trim())) lines.push(line);
        line = [];
      }
    } else if (c === '"' && value === "" && !closed) quoted = true;
    else if (closed || c === '"')
      throw Error("Invalid quoting in row " + (lines.length + 1) + ".");
    else value += c;
  }
  if (quoted) throw Error("A quoted field was left open.");
  line.push(value);
  if (line.some((v) => v.trim())) lines.push(line);
  return raw ? lines : parseRows(lines);
}
