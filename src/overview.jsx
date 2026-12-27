import React, { useState } from "react";
import {
  ArrowUpRight,
  Target,
  Plus,
  ArrowRight,
  ChartPie,
  Pencil,
  Trash2,
} from "lucide-react";
import { Icon, Modal } from "./ui";
import { amount, money, row } from "./money";
import { monthBudget, monthName, monthlyHistory, overview } from "./ledger";

const colors = [
  "var(--accent)",
  "#3db5a2",
  "#729de8",
  "#eeae57",
  "#db7992",
  "#739595",
];
function Breakdown({ summary, filter }) {
  const { categories, chartTotal } = summary;
  const shown =
    categories.length > 4
      ? [
          ...categories.slice(0, 3),
          ["Remaining", categories.slice(3).reduce((n, [, v]) => n + v, 0)],
        ]
      : categories;
  let angle = 0;
  const arcs = shown.map(([, v], i) => {
    const start = angle;
    angle += (v / chartTotal) * 360;
    return colors[i] + " " + start + "deg " + angle + "deg";
  });
  return (
    <article className="allocation">
      <header>
        <b>Spending by category</b>
        <ChartPie />
      </header>
      {chartTotal > 0 ? (
        <div className="breakdown">
          <div
            className="ring"
            aria-hidden="true"
            style={{ background: "conic-gradient(" + arcs.join(",") + ")" }}
          >
            <span>{categories.length}</span>
          </div>
          <div className="legend">
            {shown.map(([category, v], i) => {
              const group = categories.length > 4 && i === 3;
              return (
                <button
                  key={i}
                  disabled={group}
                  title={category + " · " + money(v)}
                  onClick={() => filter(category)}
                >
                  <i style={{ background: colors[i] }} />
                  <span>{category}</span>
                  <b>{Math.round((v / chartTotal) * 100)}%</b>
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="breakdown">
          <div className="ring" aria-hidden="true">
            <span>0</span>
          </div>
          <p>Record spending to see your category mix.</p>
        </div>
      )}
    </article>
  );
}
export function Overview({
  rows,
  visible,
  period,
  limit,
  editLimit,
  filter,
  setPeriod,
  filtered,
}) {
  const info = overview(visible);
  const full = rows.filter((r) => !period || r.date.startsWith(period));
  const periodData = overview(full);
  const budget = monthBudget(periodData.spent, limit);
  return (
    <div className="stats financialStats">
      <article className="spending">
        <header>
          <b>{filtered ? "Filtered spending" : "Total spending"}</b>
          <ArrowUpRight />
        </header>
        <h2>{money(info.spent)}</h2>
        <small>
          {info.count} {info.count === 1 ? "expense" : "expenses"} ·{" "}
          {money(info.count ? info.spent / info.count : 0)} avg.
        </small>
        <div className="cash">
          <span>
            Income <b>{money(info.income)}</b>
          </span>
          <span>
            Net <b>{money(info.balance)}</b>
          </span>
        </div>
      </article>
      <article className="budget">
        <header>
          <b>{period ? "Monthly budget" : "Monthly limits"}</b>
          {period && limit ? (
            <Icon label="Edit budget" icon={Pencil} onClick={editLimit} />
          ) : (
            <Target />
          )}
        </header>
        {period && budget ? (
          <>
            <div>
              <h2>{money(Math.abs(budget.remaining))}</h2>
              <small>
                {budget.remaining < 0 ? "Over budget" : "Left"} of{" "}
                {money(limit)}
              </small>
            </div>
            <div className={"meter " + (budget.remaining < 0 ? "over" : "")}>
              <span style={{ width: budget.ratio + "%" }} />
            </div>
            <small>{budget.percent}% spent · All categories</small>
          </>
        ) : (
          <>
            <p>
              {period
                ? "Set a limit for " +
                  monthName(period) +
                  " to see how much is left."
                : "Choose a month to set or review its budget."}
            </p>
            {period ? (
              <button className="outline" onClick={editLimit}>
                <Plus />
                Set budget
              </button>
            ) : (
              <button className="outline" onClick={() => setPeriod(new Date())}>
                This month
                <ArrowRight />
              </button>
            )}
          </>
        )}
      </article>
      <Breakdown summary={info} filter={filter} />
    </div>
  );
}

export function HistoryChart({ rows, period, setPeriod, close }) {
  const history = monthlyHistory(rows, period);
  const max = Math.max(
    1,
    ...history.flatMap((d) => [Math.abs(d.spent), d.income]),
  );
  return (
    <Modal title="Six-month overview" close={close}>
      <div className="gapForm">
        <p>
          Monthly totals across all categories and payments. Choose a month to
          open its sheet.
        </p>
        <div className="barLegend">
          <i />
          Expenses
          <i />
          Income
        </div>
        <div className="bars">
          {history.map((d) => (
            <button
              key={d.value}
              onClick={() => {
                setPeriod(d.value);
                close();
              }}
              title={money(d.spent) + " spent · " + money(d.income) + " income"}
            >
              <div>
                <i
                  style={{ height: Math.max(1, (d.spent / max) * 100) + "%" }}
                />
                <i
                  style={{ height: Math.max(1, (d.income / max) * 100) + "%" }}
                />
              </div>
              {d.label}
            </button>
          ))}
        </div>
        <div className="totals">
          {history.map((d) => (
            <div className="line" key={d.value}>
              <b>{d.label}</b>
              <span>{money(d.spent)}</span>
              <span>{money(d.income)}</span>
            </div>
          ))}
        </div>
        <small>
          Net refunds appear in the totals. Bars show positive amounts only.
        </small>
      </div>
    </Modal>
  );
}

export function BudgetEditor({ limit, period, save, close, previous }) {
  const [value, write] = useState(limit ? (limit / 100).toFixed(2) : ""),
    [err, fail] = useState("");
  function submit(e) {
    e.preventDefault();
    try {
      const n = amount(value);
      if (n <= 0) throw Error("Enter a positive monthly limit.");
      save(n);
    } catch (e) {
      fail(e.message);
    }
  }
  return (
    <Modal title="Monthly budget" close={close}>
      <form onSubmit={submit}>
        <p>
          Set a spending limit for {monthName(period)}. Expenses and refunds
          count toward this limit. Income stays separate.
        </p>
        <label>
          Budget in INR
          <input
            value={value}
            inputMode="decimal"
            required
            placeholder="25000"
            onChange={(e) => write(e.target.value)}
          />
        </label>
        {previous && (
          <button
            type="button"
            onClick={() => write((previous / 100).toFixed(2))}
          >
            Use last month’s {money(previous)}
          </button>
        )}
        {err && <strong role="alert">{err}</strong>}
        <footer>
          {limit && (
            <Icon
              icon={Trash2}
              label="Remove limit"
              onClick={() => save(null)}
            />
          )}
          <button className="primary">Save budget</button>
        </footer>
      </form>
    </Modal>
  );
}

export function Transaction({ close, save, day, selected }) {
  const [kind, choose] = useState("Expense"),
    [err, fail] = useState("");
  function submit(e) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget));
    try {
      const entry = row([
        f.date,
        f.label.trim(),
        f.category.trim(),
        f.payment.trim(),
        f.amount,
        kind === "Income" ? "Income" : "Expense",
      ]);
      if (entry.amount <= 0) throw Error("Enter a positive amount.");
      if (kind === "Refund") entry.amount *= -1;
      save(entry);
    } catch (e) {
      fail(e.message);
    }
  }
  return (
    <Modal title="New transaction" close={close}>
      <form onSubmit={submit}>
        <label>
          Description
          <input name="label" required placeholder="Lunch, salary, train…" />
        </label>
        <div className="segments">
          {["Expense", "Income", "Refund"].map((t) => (
            <button
              type="button"
              className={kind === t ? "active" : ""}
              key={t}
              onClick={() => choose(t)}
            >
              {t}
            </button>
          ))}
        </div>
        <div className="pair">
          <label>
            Amount in INR
            <input
              required
              name="amount"
              inputMode="decimal"
              placeholder="0.00"
            />
          </label>
          <label>
            Date
            <input name="date" type="date" required defaultValue={day} />
          </label>
        </div>
        <div className="pair">
          <label>
            Category
            <input
              name="category"
              list="categories"
              placeholder="Other"
              defaultValue={selected}
            />
          </label>
          <label>
            Payment
            <input name="payment" list="payments" placeholder="UPI" />
          </label>
        </div>
        {err && <strong role="alert">{err}</strong>}
        <footer>
          <button type="button" onClick={close}>
            Cancel
          </button>
          <button className="primary">Save transaction</button>
        </footer>
      </form>
    </Modal>
  );
}
