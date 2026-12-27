import React, { useState } from "react";
import {
  Plus,
  Pause,
  Play,
  Trash2,
  Pencil,
  Receipt,
  ChartColumn,
  ChevronRight,
} from "lucide-react";
import { Modal, Icon, Select } from "./ui";
import { money, row } from "./money";
import { key, date, fmt } from "./model";
import { monthName } from "./ledger";
import { cycles, settle, insights } from "./bills";
import "./next.css";
export function Billing({ startBills, rows, bills, period, limit, commit }) {
  const [view, open] = useState(startBills ? "bills" : ""),
    [selected, pick] = useState(null),
    [error, warn] = useState("");
  const today = key(new Date()),
    m = period || today.slice(0, 7);
  const ordered = [...bills].sort(
    (a, b) => Number(a.paused) - Number(b.paused) || a.due.localeCompare(b.due),
  );
  const due = ordered.filter((b) => !b.paused && b.due <= today);
  const report = insights(rows, bills, m);
  function choose(b) {
    pick(b);
    warn("");
    open("edit");
  }
  function write(list) {
    if (commit(rows, undefined, list)) open("bills");
  }
  function save(e) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget));
    try {
      const item = row([
        f.due,
        f.label.trim(),
        f.category.trim(),
        f.payment.trim(),
        f.amount,
      ]);
      if (item.amount <= 0) throw Error("Enter a positive amount.");
      const b = {
        id: selected?.id || item.id,
        label: item.label,
        category: item.category,
        payment: item.payment,
        amount: item.amount,
        due: f.due,
        cycle: f.cycle,
        paused: selected?.paused || false,
        anchor:
          selected?.due === f.due ? selected.anchor : date(f.due).getDate(),
      };
      write([...bills.filter((x) => x.id !== b.id), b]);
    } catch (err) {
      warn(err.message);
    }
  }
  return (
    <>
      <button className="outline" onClick={() => open("report")}>
        <ChartColumn />
        Insights
      </button>
      <button className="outline" onClick={() => open("bills")}>
        <Receipt />
        Bills
        {due.length > 0 && (
          <span aria-hidden="true" className="dueBadge">
            {due.length}
          </span>
        )}
      </button>
      {view && (
        <Modal
          title={
            {
              bills: "Recurring bills",
              edit: selected ? "Edit bill" : "New bill",
              report: "Monthly insights",
              pay: "Confirm payment",
            }[view]
          }
          close={() => open("")}
        >
          {view === "report" && (
            <div className="nextStack">
              <div className="reportHero">
                <div className="eyebrow">{monthName(m)} · Net spending</div>
                <h2>{money(report.current.spent)}</h2>
                <p>
                  {report.delta === 0
                    ? "Unchanged from last month"
                    : money(Math.abs(report.delta)) +
                      (report.delta > 0 ? " more" : " less") +
                      " than the previous month"}
                </p>
              </div>
              <div className="pair">
                <div>
                  <small>Income less spending</small>
                  <h3>{money(report.current.balance)}</h3>
                </div>
                <div>
                  <small>Savings rate</small>
                  <h3>
                    {report.savings === null
                      ? "No income recorded"
                      : report.savings + "%"}
                  </h3>
                </div>
              </div>
              <button className="nextLine" onClick={() => open("bills")}>
                <span>
                  {report.installments} unpaid installments due this month
                </span>
                <b>{money(report.committed)}</b>
                <ChevronRight />
              </button>
              {limit && (
                <p>
                  Budget after scheduled bills ·{" "}
                  <b>
                    {money(limit - report.current.spent - report.committed)}
                  </b>
                </p>
              )}
              <small>
                Based on the full month. Bills due in earlier months are
                excluded. Early payments count on the date paid.
              </small>
              {report.current.categories.length > 0 && (
                <h3>Top spending categories</h3>
              )}
              {report.current.categories.slice(0, 5).map(([name, sum]) => (
                <div key={name}>
                  <header>
                    <span>{name}</span>
                    <b>{money(sum)}</b>
                  </header>
                  <div className="meter">
                    <i
                      style={{
                        width: (sum / report.current.chartTotal) * 100 + "%",
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
          {view === "bills" && (
            <div className="nextStack">
              <header>
                <b>{due.length} due or overdue</b>
                <button className="primary" onClick={() => choose(null)}>
                  <Plus />
                  New bill
                </button>
              </header>
              <small>
                Each payment needs your confirmation. No money is transferred.
              </small>
              {ordered.map((b) => (
                <div key={b.id} className="billItem">
                  <header>
                    <b>{b.label}</b>
                    <b>{money(b.amount)}</b>
                  </header>
                  <small className={!b.paused && b.due < today ? "behind" : ""}>
                    {b.paused
                      ? "Paused"
                      : b.due < today
                        ? "Overdue"
                        : b.due === today
                          ? "Due today"
                          : "Next payment"}{" "}
                    ·{" "}
                    {fmt(date(b.due), {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}{" "}
                    · {b.cycle}
                  </small>
                  <div className="line">
                    <Icon
                      label={"Edit " + b.label}
                      icon={Pencil}
                      onClick={() => choose(b)}
                    />
                    <Icon
                      label={(b.paused ? "Resume " : "Pause ") + b.label}
                      icon={b.paused ? Play : Pause}
                      onClick={() =>
                        write(
                          bills.map((x) =>
                            x === b ? { ...x, paused: !b.paused } : x,
                          ),
                        )
                      }
                    />
                    <Icon
                      label={"Delete " + b.label}
                      icon={Trash2}
                      onClick={() => {
                        if (
                          confirm(
                            "Remove this schedule? Paid expenses will remain.",
                          )
                        )
                          write(bills.filter((x) => x !== b));
                      }}
                    />
                    <div className="spacer" />
                    {!b.paused && (
                      <button
                        className="active"
                        onClick={() => {
                          pick(b);
                          open("pay");
                        }}
                      >
                        Mark paid
                      </button>
                    )}
                  </div>
                </div>
              ))}
              {!bills.length && (
                <p>Add rent, subscriptions or other regular expenses here.</p>
              )}
            </div>
          )}
          {view === "pay" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const next = settle(
                  bills,
                  rows,
                  selected.id,
                  selected.due,
                  e.currentTarget.paidOn.value,
                );
                if (commit(next.rows, undefined, next.bills)) open("bills");
              }}
            >
              <h3>
                {selected.label} · {money(selected.amount)}
              </h3>
              <label>
                Payment date
                <input
                  required
                  type="date"
                  name="paidOn"
                  defaultValue={today}
                  max={today}
                />
              </label>
              <small>
                This records one expense and advances the next due date.
              </small>
              <button className="primary">Record payment</button>
            </form>
          )}
          {view === "edit" && (
            <form onSubmit={save}>
              <label>
                Bill name
                <input
                  required
                  name="label"
                  defaultValue={selected?.label}
                  maxLength="100"
                />
              </label>
              <div className="pair">
                <label>
                  Amount in INR
                  <input
                    required
                    name="amount"
                    inputMode="decimal"
                    defaultValue={
                      selected ? (selected.amount / 100).toFixed(2) : ""
                    }
                  />
                </label>
                <label>
                  Frequency
                  <Select
                    name="cycle"
                    options={cycles}
                    defaultValue={selected?.cycle}
                  />
                </label>
              </div>
              <label>
                Next due date
                <input
                  required
                  type="date"
                  name="due"
                  defaultValue={selected?.due || today}
                />
              </label>
              <div className="pair">
                <label>
                  Category
                  <input
                    name="category"
                    defaultValue={selected?.category || "Bills"}
                  />
                </label>
                <label>
                  Payment method
                  <input
                    name="payment"
                    defaultValue={selected?.payment || "UPI"}
                  />
                </label>
              </div>
              {error && <p role="alert">{error}</p>}
              <button className="primary">Save bill</button>
            </form>
          )}
        </Modal>
      )}
    </>
  );
}
