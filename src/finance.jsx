import { Portfolio, Reports } from "./portfolio";
import { Receipt, Statement, SavedViews } from "./receipts";
import { Books } from "./books";
import { ledgerFormula } from "./workbook.js";
import { baseFinance } from "./wealth";
import {
  Wallet,
  BookOpen,
  LayoutGrid,
  Paperclip,
  Bookmark,
  Landmark,
  ChartPie,
} from "lucide-react";
import "./financePro.css";
import React, { useLayoutEffect, useRef, useState } from "react";
import {
  Plus,
  Trash2,
  Download,
  Upload,
  Undo2,
  Redo2,
  Copy,
  Search,
  SlidersHorizontal,
  ChartNoAxesColumn,
  ArrowRight,
  FileSpreadsheet,
  ChevronLeft,
  ChevronRight,
  X,
  Tag,
} from "lucide-react";
import { Icon, Modal, Select } from "./ui";
import { key, date, month as shiftMonth } from "./model";
import {
  money,
  amount,
  columns,
  parseRows,
  loadWorkbook,
  workbook,
} from "./money";
import { BudgetEditor, Overview, Transaction, HistoryChart } from "./overview";
import {
  kindOf,
  total,
  overview,
  monthBudget,
  monthKey,
  monthName,
  duplicateCount,
  delimited,
  exportCSV,
} from "./ledger";
import "./sheet.css";
const fields = ["date", "label", "category", "payment", "amount", "kind"];
const categories = [
  "Food",
  "Transport",
  "Rent",
  "Shopping",
  "Education",
  "Subscriptions",
  "Other",
];
function Formula({ rows }) {
  const [custom, write] = useState(null);
  const text =
    custom ??
    (rows.some((r) => kindOf(r) === "Income")
      ? '=SUMIF(F:F,"Expense",E:E)'
      : "=SUM(E:E)");
  let result;
  try {
    const { value, currency } = ledgerFormula(text, rows);
    result = currency ? money(Math.round(value * 100)) : value;
  } catch (e) {
    result = e.message;
  }
  return (
    <div className="formula">
      <span>ƒx</span>
      <input
        aria-label="Expense formula"
        value={text}
        onChange={(e) => write(e.target.value)}
        list="formulas"
        spellCheck="false"
      />
      <datalist id="formulas">
        {[
          "=SUM(E:E)",
          "=AVERAGE(E:E)",
          "=MAX(E:E)",
          '=COUNTIF(C:C,"Food")',
          '=IF(E1>1000,"High","OK")',
          '=XLOOKUP("Rent",B:B,E:E)',
          "=MIN(E:E)",
          '=SUMIF(F:F,"Expense",E:E)',
          '=SUMIF(F:F,"Income",E:E)',
          '=SUMIF(C:C,"Food",E:E)',
        ].map((f) => (
          <option key={f}>{f}</option>
        ))}
      </datalist>
      <output>{result}</output>
    </div>
  );
}
const allCategories = "All categories";
const allPayments = "All payments";
const allKinds = "All kinds";
const defaults = {
  category: allCategories,
  payment: allPayments,
  kind: allKinds,
  q: "",
};
const ordered = (set) =>
  Array.from(new Set(set.filter(Boolean))).sort((a, b) => a.localeCompare(b));

export function Finance({
  wealth: w = baseFinance(),
  target,
  startBills,
  startLimits,
  allocations,
  rows,
  budgets,
  bills,
  update,
}) {
  const [tab, view] = useState("Workbooks"),
    [detail, inspect] = useState(null);
  const save = (wealth) => commit(rows, budgets, bills, allocations, wealth);
  const [period, periodTo] = useState(
      target?.date?.slice(0, 7) || monthKey(new Date()),
    ),
    [filters, setFilters] = useState({ ...defaults, q: target?.label || "" });
  const { q, category, payment, kind } = filters;
  const [sort, order] = useState(null),
    [msg, setMsg] = useState(""),
    [modal, open] = useState("");
  const [selected, select] = useState([]),
    [showTools, expand] = useState(false);
  const [past, remember] = useState([]),
    [future, forward] = useState([]);
  const [loading, busy] = useState(false);
  const pendingFocus = useRef(false);
  const categoryNames = ordered([
    ...(allocations[period] || []).map((c) => c.name),
    ...categories,
    "Salary",
    "Healthcare",
    "Travel",
    "Utilities",
    ...rows.map((r) => r.category),
  ]);
  const payments = ordered([
    ...w.accounts.map((a) => a.name),
    "UPI",
    "Cash",
    "Card",
    "Bank",
    ...rows.map((r) => r.payment),
  ]);
  const narrowed =
    category !== allCategories ||
    payment !== allPayments ||
    kind !== allKinds ||
    !!q;
  const filtered = rows.filter(
    (r) =>
      (!period || r.date.startsWith(period)) &&
      (category === allCategories || category === r.category) &&
      (payment === allPayments || payment === r.payment) &&
      (kind === allKinds || kind === kindOf(r)) &&
      [r.label, r.category, r.payment, r.date, kindOf(r)]
        .join(" ")
        .toLowerCase()
        .includes(q.toLowerCase()),
  );
  if (sort)
    filtered.sort((a, b) => {
      const { k, dir } = sort;
      if (k === "amount") return (a.amount - b.amount) * dir;
      const value = (r) => (k === "kind" ? kindOf(r) : r[k]);
      return value(a).localeCompare(value(b), "en", { numeric: true }) * dir;
    });
  const selection = filtered.filter((r) => selected.includes(r.id));
  const day =
    !period || period === monthKey(new Date())
      ? key(new Date())
      : period + "-01";
  const limit = budgets[period];
  const close = () => open("");
  function filter(patch) {
    setFilters({ ...filters, ...patch });
    select([]);
  }
  function setPeriod(value) {
    periodTo(typeof value === "string" ? value : monthKey(value));
    setFilters(defaults);
    select([]);
    setMsg("");
  }
  function navigate(n) {
    setPeriod(shiftMonth(period ? date(period + "-01") : new Date(), n));
  }
  function commit(
    next,
    limits = budgets,
    nextBills = bills,
    nextCaps = allocations,
    nextWealth = w,
  ) {
    if (
      !update({
        rows: next,
        budgets: limits,
        bills: nextBills,
        allocations: nextCaps,
        wealth: nextWealth,
      })
    )
      return false;
    remember([
      ...past.slice(-39),
      { rows, budgets, bills, allocations, wealth: w },
    ]);
    forward([]);
    setMsg("");
    return true;
  }
  function undo() {
    if (past.length && update(past.at(-1))) {
      forward([...future, { rows, budgets, bills, allocations, wealth: w }]);
      remember(past.slice(0, -1));
      select([]);
      setMsg("");
    }
  }
  function redo() {
    if (future.length && update(future.at(-1))) {
      remember([...past, { rows, budgets, bills, allocations, wealth: w }]);
      forward(future.slice(0, -1));
      select([]);
      setMsg("");
    }
  }
  function setLimit(value) {
    const next = { ...budgets };
    if (value) next[period] = value;
    else delete next[period];
    if (commit(rows, next)) close();
  }
  useLayoutEffect(() => {
    if (!pendingFocus.current) return;
    pendingFocus.current = false;
    document.querySelector("tbody tr:last-child input[name=label]")?.focus();
  }, [rows]);
  function insert() {
    pendingFocus.current = true;
    order(null);
    filter({ q: "" });
    if (
      !commit([
        ...rows,
        {
          id: crypto.randomUUID(),
          date: day,
          label: "",
          category: category === allCategories ? "Other" : category,
          payment: payment === allPayments ? "UPI" : payment,
          amount: 0,
          kind: kind === allKinds ? "Expense" : kind,
        },
      ])
    )
      pendingFocus.current = false;
  }
  function transaction(entry) {
    if (commit([...rows, entry])) {
      setPeriod(entry.date.slice(0, 7));
      order(null);
      close();
    }
  }
  function edit(e, r, k) {
    const input = e.target;
    const before = k === "kind" ? kindOf(r) : r[k];
    try {
      const value = k === "amount" ? amount(input.value) : input.value.trim();
      if (
        r.split &&
        ((k === "amount" && value < r.split.owed) ||
          (k === "kind" && value === "Income"))
      )
        throw Error(
          "Remove or adjust the split before changing this transaction.",
        );
      if (k === "date" && !value) throw Error("Date is required.");
      if (
        (k === "kind" && value === "Income" && r.amount < 0) ||
        (k === "amount" && value < 0 && kindOf(r) === "Income")
      )
        throw Error(
          "Income cannot be negative. Use a negative expense for refunds.",
        );
      if (
        value !== before &&
        !commit(rows.map((x) => (x.id === r.id ? { ...x, [k]: value } : x)))
      )
        throw Error("Could not save the edit.");
      input.value = k === "amount" ? (value / 100).toFixed(2) : value;
    } catch (error) {
      input.value = k === "amount" ? (before / 100).toFixed(2) : before;
      setMsg(error.message);
    }
  }
  function append(items) {
    const duplicates = duplicateCount(rows, items);
    const text =
      "Append " +
      items.length +
      " rows totaling " +
      money(total(items)) +
      "? Existing rows will be kept." +
      (duplicates
        ? " " + duplicates + " possible duplicate(s) will also be added."
        : "");
    if (confirm(text) && commit([...rows, ...items])) setPeriod("");
  }
  const latest = useRef(rows);
  latest.current = rows;
  async function load(e) {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    busy(true);
    try {
      if (file.size > 5e6) throw Error("Choose a file under 5 MB.");
      const items = /\.csv$/i.test(file.name)
        ? delimited(await file.text())
        : await loadWorkbook(file);
      if (rows !== latest.current)
        throw Error("Your sheet changed. Please select the file again.");
      append(items);
    } catch (err) {
      setMsg(err.message);
    } finally {
      busy(false);
    }
  }
  async function download(type) {
    try {
      const csv = type === "csv";
      const bytes = csv ? exportCSV(filtered) : await workbook(filtered);
      const a = document.createElement("a");
      a.href = URL.createObjectURL(
        new Blob([bytes], {
          type: csv
            ? "text/csv;charset=utf-8"
            : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        }),
      );
      a.download = "Expenses-" + (period || "all") + "." + type;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    } catch (e) {
      setMsg(e.message);
    }
  }
  function paste(e) {
    if (tab !== "Ledger" || e.target.closest("dialog")) return;
    const text = e.clipboardData.getData("text");
    if (!text.includes("\t") || modal) return;
    e.preventDefault();
    try {
      append(delimited(text, "\t"));
    } catch (e) {
      setMsg(e.message);
    }
  }
  function move(e) {
    if (e.target.type === "checkbox" || e.target.tagName === "SELECT") return;
    if (e.key === "Escape") {
      const input = e.target;
      input.value = input.defaultValue;
      input.blur();
      return;
    }
    const shift = { ArrowDown: 1, ArrowUp: -1, Enter: e.shiftKey ? -1 : 1 }[
      e.key
    ];
    if (!shift) return;
    e.preventDefault();
    const cell = e.target.closest("td"),
      tr = cell.parentElement;
    const next =
      tr.parentElement.children[tr.sectionRowIndex + shift]?.children[
        cell.cellIndex
      ]?.querySelector("input");
    if (next) next.focus();
    else e.target.blur();
  }
  function bulk(action, value) {
    let next;
    if (action === "delete") next = rows.filter((r) => !selection.includes(r));
    if (action === "copy")
      next = [
        ...rows,
        ...selection.map((r) => ({
          ...r,
          split: undefined,
          receipt: undefined,
          id: crypto.randomUUID(),
        })),
      ];
    if (action === "category")
      next = rows.map((r) =>
        selection.includes(r) ? { ...r, category: value } : r,
      );
    if (commit(next)) {
      select([]);
      close();
    }
  }
  return (
    <section className="content ledger" onPaste={paste}>
      <header className="ledgerHead wrap">
        <div>
          <h1>Expenses</h1>
          <small>{monthName(period)} · INR</small>
        </div>
        <div className="spacer" />
        <button className="outline" onClick={() => open("history")}>
          <ChartNoAxesColumn />
          Trends
        </button>
        <button className="primary" onClick={() => open("new")}>
          <Plus />
          New transaction
        </button>
      </header>
      {(() => {
        const activePeriod = period || monthKey(new Date());
        const monthRows = rows.filter((r) => r.date.startsWith(activePeriod));
        const stats = overview(monthRows);
        const spent = stats.spent;
        const income = stats.income;
        const b = limit ? monthBudget(spent, limit) : null;
        return (
          <div className="workbookBudgetBar">
            <div className="wbStat">
              <small>Total spending · {monthName(activePeriod)}</small>
              <b>{money(spent)}</b>
              <span>{stats.count} {stats.count === 1 ? "expense" : "expenses"} · Income {money(income)}</span>
            </div>
            <div className="wbStat wbBudget">
              <div className="line" style={{ justifyContent: "space-between", width: "100%" }}>
                <small>Monthly budget</small>
                <div className="line" style={{ gap: 4 }}>
                  <button
                    className="sm outline"
                    aria-label="Previous month"
                    onClick={() => setPeriod(monthKey(shiftMonth(date(activePeriod + "-01"), -1)))}
                  >
                    &lt;
                  </button>
                  <button
                    className="sm outline"
                    aria-label="Next month"
                    onClick={() => setPeriod(monthKey(shiftMonth(date(activePeriod + "-01"), 1)))}
                  >
                    &gt;
                  </button>
                  <button className="sm outline" onClick={() => open("budget")}>
                    {limit ? "Edit budget" : "+ Set budget"}
                  </button>
                </div>
              </div>
              {b ? (
                <>
                  <b className={b.remaining < 0 ? "overBudget" : ""}>
                    {money(limit)} <small style={{ fontWeight: 400, color: "var(--dim)" }}>({b.remaining < 0 ? money(-b.remaining) + " over" : money(b.remaining) + " left"})</small>
                  </b>
                  <div className="wbMeter" aria-label="Budget progress">
                    <span
                      className={b.remaining < 0 ? "over" : ""}
                      style={{ width: Math.min(100, Math.round(b.ratio)) + "%" }}
                    />
                  </div>
                </>
              ) : (
                <>
                  <b>No limit set</b>
                  <span>Set a monthly budget to track remaining spend.</span>
                </>
              )}
            </div>
          </div>
        );
      })()}
      <Books {...{ w, save, filtered, undo, redo, past, future }} />
      {false && (
        <>
          <Overview
            rows={rows}
            visible={filtered}
            filtered={narrowed}
            {...{ period, limit, setPeriod }}
            editLimit={() => open("budget")}
            filter={(v) => filter({ category: v })}
          />
          <section className="tablePanel">
            <header>
              <div className="line">
                <h2>Transactions</h2>
                <span className="count">{filtered.length}</span>
              </div>
              <div className="line wrap transfers">
                <label className="outline">
                  <Upload />
                  {loading ? "Reading…" : "Import"}
                  <input
                    type="file"
                    hidden
                    disabled={loading}
                    accept=".csv,.xlsx"
                    onChange={load}
                  />
                </label>
                <button className="outline" onClick={() => download("xlsx")}>
                  <FileSpreadsheet />
                  Excel
                </button>
                <button className="outline" onClick={() => download("csv")}>
                  <Download />
                  CSV
                </button>
                <button className="addRow" onClick={insert}>
                  <Plus />
                  Add row
                </button>
              </div>
            </header>
            <div className="line wrap ledgerBar">
              <div className="periodControl line">
                <Icon
                  icon={ChevronLeft}
                  label="Previous month"
                  onClick={() => navigate(-1)}
                />
                <input
                  type="month"
                  aria-label="Period"
                  value={period}
                  onChange={(e) => setPeriod(e.target.value)}
                />
                <Icon
                  icon={ChevronRight}
                  label="Next month"
                  onClick={() => navigate(1)}
                />
              </div>
              <button
                className={!period ? "active" : ""}
                onClick={() => setPeriod("")}
              >
                All dates
              </button>
              <label className="searchBox">
                <Search />
                <input
                  type="search"
                  aria-label="Search transactions"
                  placeholder="Search transactions"
                  value={q}
                  onChange={(e) => filter({ q: e.target.value })}
                />
              </label>
              <Select
                aria-label="Category"
                value={category}
                onChange={(e) => filter({ category: e.target.value })}
                options={[allCategories, ...categoryNames]}
              />
              <Icon
                icon={SlidersHorizontal}
                label="More filters"
                aria-pressed={showTools}
                onClick={() => expand(!showTools)}
              />
              <div className="line edits">
                <Icon
                  icon={Undo2}
                  label="Undo edit"
                  disabled={!past.length}
                  onClick={undo}
                />
                <Icon
                  icon={Redo2}
                  label="Redo edit"
                  disabled={!future.length}
                  onClick={redo}
                />
              </div>
            </div>
            {(showTools || narrowed) && (
              <div className="line wrap secondaryFilters">
                {showTools && (
                  <>
                    <Select
                      aria-label="Payment"
                      value={payment}
                      onChange={(e) => filter({ payment: e.target.value })}
                      options={[allPayments, ...payments]}
                    />
                    <Select
                      aria-label="Kind"
                      value={kind}
                      onChange={(e) => filter({ kind: e.target.value })}
                      options={[allKinds, "Expense", "Income"]}
                    />
                  </>
                )}
                {narrowed && (
                  <>
                    <small>Showing {filtered.length} matching rows</small>
                    <button onClick={() => filter(defaults)}>
                      <X />
                      Clear filters
                    </button>
                  </>
                )}
              </div>
            )}
            {selection.length > 0 && (
              <div className="line wrap selection">
                <b>{selection.length} selected</b>
                <button onClick={() => open("category")}>
                  <Tag />
                  Categorize
                </button>
                <button onClick={() => bulk("copy")}>
                  <Copy />
                  Duplicate
                </button>
                <button onClick={() => open("delete")}>
                  <Trash2 />
                  Delete selected
                </button>
                <div className="spacer" />
                <Icon
                  icon={X}
                  label="Clear selection"
                  onClick={() => select([])}
                />
              </div>
            )}
            {msg && <strong role="alert">{msg}</strong>}
            <Formula rows={filtered} />
            <div className="sheet">
              <table onKeyDown={move}>
                <thead>
                  <tr>
                    <th>
                      <input
                        type="checkbox"
                        aria-label="Select all visible"
                        checked={
                          filtered.length > 0 &&
                          selection.length === filtered.length
                        }
                        onChange={(e) =>
                          select(
                            e.target.checked ? filtered.map((r) => r.id) : [],
                          )
                        }
                      />
                    </th>
                    {columns.map((c, i) => (
                      <th
                        key={c}
                        aria-sort={
                          sort?.k === fields[i]
                            ? sort.dir === 1
                              ? "ascending"
                              : "descending"
                            : "none"
                        }
                      >
                        <button
                          onClick={() =>
                            order({
                              k: fields[i],
                              dir: sort?.k === fields[i] ? -sort.dir : 1,
                            })
                          }
                        >
                          <small>{String.fromCharCode(65 + i)}</small>
                          {c}
                          {sort?.k === fields[i]
                            ? sort.dir === 1
                              ? " ↑"
                              : " ↓"
                            : ""}
                        </button>
                      </th>
                    ))}
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((r, n) => (
                    <tr
                      key={r.id}
                      className={
                        (selected.includes(r.id) ? "highlight " : "") +
                        (kindOf(r) === "Income" || r.amount < 0 ? "credit" : "")
                      }
                    >
                      <th>
                        <label>
                          <input
                            type="checkbox"
                            aria-label={"Select row " + (n + 1)}
                            checked={selected.includes(r.id)}
                            onChange={(e) =>
                              select(
                                e.target.checked
                                  ? [...selected, r.id]
                                  : selected.filter((id) => id !== r.id),
                              )
                            }
                          />
                          <small>{n + 1}</small>
                        </label>
                      </th>
                      {fields.map((k) => (
                        <td key={k}>
                          {k === "kind" ? (
                            <Select
                              name="kind"
                              aria-label={"kind " + (n + 1)}
                              options={["Expense", "Income"]}
                              value={kindOf(r)}
                              onChange={(e) => edit(e, r, k)}
                            />
                          ) : (
                            <input
                              aria-label={k + " " + (n + 1)}
                              key={r[k]}
                              name={k}
                              placeholder={
                                k === "label" ? "Description" : undefined
                              }
                              type={k === "date" ? "date" : "text"}
                              list={
                                k === "category"
                                  ? "categories"
                                  : k === "payment"
                                    ? "payments"
                                    : undefined
                              }
                              defaultValue={
                                k === "amount"
                                  ? (r.amount / 100).toFixed(2)
                                  : r[k]
                              }
                              onFocus={(e) => e.target.select()}
                              onBlur={(e) => edit(e, r, k)}
                            />
                          )}
                        </td>
                      ))}
                      <td className="rowTools">
                        <button
                          className={r.receipt || r.split ? "hasReceipt" : ""}
                          aria-label={"Receipt and split " + (n + 1)}
                          title="Receipt and split"
                          onClick={() => inspect(r)}
                        >
                          <Paperclip />
                        </button>
                        <Icon
                          label="Delete row"
                          icon={Trash2}
                          onClick={() =>
                            commit(rows.filter((x) => x.id !== r.id))
                          }
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!filtered.length && (
                <div className="empty">
                  <FileSpreadsheet />
                  <h3>
                    {narrowed
                      ? "No matching transactions"
                      : "Your sheet is ready"}
                  </h3>
                  <p>
                    {narrowed
                      ? "Try a different category or clear the filters."
                      : "Add a row, paste a range or import an Excel or CSV file."}
                  </p>
                  <button onClick={narrowed ? () => filter(defaults) : insert}>
                    {narrowed ? "Reset search" : "Add an expense"}{" "}
                    <ArrowRight />
                  </button>
                </div>
              )}
            </div>
            <div className="line wrap ledgerFoot">
              <small>
                {filtered.length} {filtered.length === 1 ? "row" : "rows"}
              </small>
              <div className="spacer" />
              <small>Amounts in INR · Saved on cell exit</small>
            </div>
          </section>
        </>
      )}
      {modal === "bank" && (
        <Statement
          {...{ rows, payments, commit }}
          close={(added) => {
            if (added === true) {
              setPeriod("");
              setFilters(defaults);
            }
            close();
          }}
        />
      )}
      {modal === "views" && (
        <SavedViews
          {...{ w, save, filters, sort, close }}
          apply={(v) => {
            setFilters(v.filters);
            order(v.sort);
            select([]);
            close();
          }}
        />
      )}
      {detail && (
        <Receipt
          item={detail}
          close={() => inspect(null)}
          save={(item) =>
            commit(rows.map((r) => (r.id === item.id ? item : r)))
          }
        />
      )}
      <datalist id="categories">
        {categoryNames.map((v) => (
          <option key={v}>{v}</option>
        ))}
      </datalist>
      <datalist id="payments">
        {payments.map((v) => (
          <option key={v}>{v}</option>
        ))}
      </datalist>
      {tab === "Ledger" && (
        <details>
          <summary>Sheet guide</summary>
          <p>
            Use Tab across columns and Enter or ↑ ↓ between rows. Escape cancels
            an active input. Enter refunds as negative expenses. Budget progress
            uses every expense in the selected month. Category shares use
            positive category balances.
          </p>
          <p>
            Calculate visible amounts with =SUM(E:E), =AVERAGE(E1:E3),
            =MIN(E:E), =MAX(E:E) or =SUMIF(C:C,"Food",E:E). When income is
            present the default formula sums expenses only. SUM(E:E) adds all
            visible amounts. Use SUMIF on column F to select a kind.
          </p>
          <p>
            Paste rows from a spreadsheet or import plain values from the first
            XLSX sheet or CSV under 5 MB. Use Date (YYYY-MM-DD), Description,
            Category, Payment, Amount and optionally Kind (Expense or Income).
            Export includes visible rows. CSV prefixes formula-like text with an
            apostrophe. Use Excel to preserve text exactly.
          </p>
        </details>
      )}
          {modal === "budget" && (
        <BudgetEditor
          {...{ close, period, limit }}
          previous={budgets[monthKey(shiftMonth(date(period + "-01"), -1))]}
          save={setLimit}
        />
      )}
      {modal === "new" && (
        <Transaction
          {...{ close, day }}
          selected={category === allCategories ? "" : category}
          save={transaction}
        />
      )}
      {modal === "history" && (
        <HistoryChart {...{ rows, period, setPeriod, close }} />
      )}
      {modal === "category" && (
        <Modal title="Categorize selected rows" close={close}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const v = e.target.category.value.trim();
              if (v) bulk("category", v);
            }}
          >
            <label>
              New category
              <input name="category" list="categories" required />
            </label>
            <button className="primary">Apply category</button>
          </form>
        </Modal>
      )}
      {modal === "delete" && (
        <Modal title="Delete selected rows?" close={close}>
          <div className="gapForm">
            <p>
              Remove {selection.length} selected transactions from this sheet.
            </p>
            <button className="primary" onClick={() => bulk("delete")}>
              Confirm removal
            </button>
          </div>
        </Modal>
      )}
    </section>
  );
}
