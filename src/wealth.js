import { key, date, month, add } from "./model.js";
import { amount, row } from "./money.js";
import { delimited, kindOf, overview } from "./ledger.js";
import { advanceBill } from "./bills.js";

export const baseFinance = () => ({
  accounts: [],
  transfers: [],
  goals: [],
  loans: [],
  views: [],
  books: [],
});
const safe = Number.isSafeInteger;
const text = (v) => typeof v === "string";
const validDay = (v) =>
  text(v) && /^\d{4}-\d\d-\d\d$/.test(v) && key(date(v)) === v;
const list = (a, fn) =>
  Array.isArray(a) &&
  a.every((v) => v && text(v.id) && v.id && fn(v)) &&
  new Set(a.map((v) => v.id)).size === a.length;
export function validWealth(w) {
  if (w === undefined) return true;
  if (
    !w ||
    !list(
      w.accounts,
      (a) =>
        text(a.name) &&
        !!a.name.trim() &&
        ["Bank", "Cash", "Wallet", "Credit card"].includes(a.type) &&
        safe(a.opening) &&
        Number.isInteger(a.cycle) &&
        a.cycle >= 1 &&
        a.cycle <= 31 &&
        safe(a.limit) &&
        a.limit >= 0,
    )
  )
    return false;
  const ids = new Set(w.accounts.map((a) => a.id));
  return (
    new Set(w.accounts.map((a) => a.name.toLowerCase())).size === ids.size &&
    list(
      w.transfers,
      (t) =>
        ids.has(t.from) &&
        ids.has(t.to) &&
        t.from !== t.to &&
        safe(t.amount) &&
        t.amount > 0 &&
        validDay(t.date),
    ) &&
    list(
      w.goals,
      (g) =>
        text(g.name) &&
        safe(g.target) &&
        g.target > 0 &&
        safe(g.saved) &&
        g.saved >= 0 &&
        validDay(g.date),
    ) &&
    list(
      w.loans,
      (l) =>
        text(l.name) &&
        safe(l.principal) &&
        l.principal > 0 &&
        Number.isFinite(l.rate) &&
        l.rate >= 0 &&
        l.rate <= 100 &&
        Number.isInteger(l.term) &&
        l.term >= 1 &&
        l.term <= 600 &&
        validDay(l.date) &&
        Number.isInteger(l.paid) &&
        l.paid >= 0 &&
        l.paid <= l.term,
    ) &&
    list(
      w.views,
      (v) =>
        text(v.name) &&
        v.filters &&
        ["category", "payment", "q", "kind"].every((k) => text(v.filters[k])) &&
        (!v.sort ||
          (["date", "label", "category", "payment", "amount", "kind"].includes(
            v.sort.k,
          ) &&
            [1, -1].includes(v.sort.dir))),
    ) &&
    list(
      w.books,
      (b) =>
        text(b.name) &&
        b.sheets?.length > 0 &&
        list(
          b.sheets,
          (s) =>
            text(s.name) &&
            s.cells &&
            typeof s.cells === "object" &&
            !Array.isArray(s.cells) &&
            Object.entries(s.cells).every(
              ([k, v]) => /^[A-Z][1-9]\d{0,2}$/.test(k) && text(v),
            ) &&
            safe(s.threshold),
        ),
    )
  );
}
export function validExtras(r) {
  return (
    (!r.receipt ||
      (text(r.receipt) &&
        r.receipt.length <= 1100000 &&
        /^data:image\/(png|jpeg|webp);base64,[a-z0-9+/=]+$/i.test(
          r.receipt,
        ))) &&
    (!r.split ||
      (text(r.split.with) &&
        !!r.split.with.trim() &&
        safe(r.split.owed) &&
        r.split.owed > 0 &&
        r.split.owed <= r.amount &&
        r.kind !== "Income" &&
        typeof r.split.settled === "boolean"))
  );
}
export function loanInfo(l) {
  const rate = l.rate / 1200;
  const emi = rate
    ? (l.principal * rate) / (1 - (1 + rate) ** -l.term)
    : l.principal / l.term;
  const left = l.term - l.paid;
  const remaining = rate
    ? (emi * (1 - (1 + rate) ** -left)) / rate
    : emi * left;
  return {
    emi: Math.round(emi),
    remaining: Math.round(remaining),
    interest: Math.round(emi * l.term - l.principal),
    next: left ? key(month(date(l.date), l.paid)) : null,
  };
}
export function accountBalance(w, a, rows, until) {
  let balance = BigInt(a.opening);
  for (const r of rows)
    if (r.payment === a.name && r.date <= until)
      balance += BigInt(kindOf(r) === "Income" ? r.amount : -r.amount);
  for (const t of w.transfers)
    if (t.date <= until)
      balance +=
        BigInt(t.amount) *
        BigInt(Number(t.to === a.id) - Number(t.from === a.id));
  if (!safe(Number(balance)))
    throw Error("Account balance outside supported range");
  return Number(balance);
}
export function statementDate(a, today) {
  const d = date(today);
  const end = (n) =>
    key(
      new Date(
        d.getFullYear(),
        d.getMonth() + n,
        Math.min(
          a.cycle,
          new Date(d.getFullYear(), d.getMonth() + n + 1, 0).getDate(),
        ),
        12,
      ),
    );
  return end(0) <= today ? end(0) : end(-1);
}
export function forecast(rows, bills, loans, today) {
  const end = key(add(date(today), 30));
  const actual = overview(rows.filter((r) => r.date > today && r.date <= end));
  const payments = [];
  for (const b of bills.filter((b) => !b.paused)) {
    let next = b;
    while (next.due <= end && payments.length < 10000) {
      payments.push({ date: next.due, label: b.label, amount: b.amount });
      next = advanceBill(next);
    }
  }
  for (const l of loans) {
    const { emi } = loanInfo(l);
    for (let i = l.paid; i < l.term; i++) {
      const due = key(month(date(l.date), i));
      if (due > end) break;
      payments.push({ date: due, label: l.name + " EMI", amount: emi });
    }
  }
  payments.sort((a, b) => a.date.localeCompare(b.date));
  const committed = payments.reduce((n, p) => n + p.amount, 0);
  return { end, payments, committed, net: actual.balance - committed, actual };
}
export function pivot(rows, dimension) {
  const groups = new Map();
  for (const r of rows) {
    const k =
      dimension === "Month"
        ? r.date.slice(0, 7)
        : r[dimension.toLowerCase()] || "Other";
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(r);
  }
  return [...groups]
    .map(([name, items]) => ({ name, ...overview(items), count: items.length }))
    .sort((a, b) => b.spent - a.spent);
}
export function outliers(rows) {
  const groups = new Map();
  const result = [];
  for (const r of rows
    .filter((r) => r.amount > 0 && kindOf(r) === "Expense")
    .sort((a, b) => a.date.localeCompare(b.date))) {
    const items = groups.get(r.category) || [];
    if (items.length >= 3) {
      const mid = Math.floor(items.length / 2),
        median =
          items.length % 2
            ? items[mid]
            : Math.round((items[mid - 1] + items[mid]) / 2);
      if (r.amount >= median * 3) result.push({ ...r, median });
    }
    let i = items.findIndex((v) => v >= r.amount);
    items.splice(i < 0 ? items.length : i, 0, r.amount);
    groups.set(r.category, items);
  }
  return result.reverse();
}
export function bankRows(text, payment, format) {
  const [header, ...records] = delimited(text, ",", true);
  const names = header.map((x) => x.toLowerCase().trim());
  const find = (...keys) => names.findIndex((k) => keys.includes(k));
  const day = find("date", "transaction date", "txn date", "value date"),
    label = find("description", "narration", "details", "particulars", "memo"),
    debit = find("debit", "withdrawal", "withdrawal amt."),
    credit = find("credit", "deposit", "deposit amt."),
    signed = find("amount", "transaction amount");
  if (day < 0 || label < 0 || (signed < 0 && (debit < 0 || credit < 0)))
    throw Error(
      "Use Date, Description and either Debit and Credit or signed Amount.",
    );
  if (!records.length || records.length > 10000)
    throw Error("Use 1 to 10,000 transactions.");
  const parse = (v) => amount((v || "0").replace(/[₹, ]/g, ""));
  return records.map((cells, n) => {
    try {
      const v = cells[day].trim();
      const parts = v.split(/[\/.-]/);
      const iso =
        parts[0].length === 4
          ? v
          : parts[2] +
            "-" +
            parts[format === "DMY" ? 1 : 0].padStart(2, "0") +
            "-" +
            parts[format === "DMY" ? 0 : 1].padStart(2, "0");
      const dr = parse(cells[debit]),
        cr = parse(cells[credit]);
      if ((dr && cr) || dr < 0 || cr < 0) throw Error("Check debit and credit");
      const net = debit >= 0 && credit >= 0 ? cr - dr : parse(cells[signed]);
      if (!net) throw Error("Missing amount");
      return row([
        iso,
        cells[label],
        "Other",
        payment,
        (Math.abs(net) / 100).toFixed(2),
        net > 0 ? "Income" : "Expense",
      ]);
    } catch (e) {
      throw Error("Statement line " + (n + 2) + " · " + e.message);
    }
  });
}
