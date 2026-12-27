import React, { useState } from "react";
import {
  Plus,
  Pencil,
  Trash2,
  Copy,
  WalletCards,
  TriangleAlert,
  Check,
} from "lucide-react";
import { Modal, Icon } from "./ui";
import { month, date } from "./model";
import { monthName, monthKey } from "./ledger";
import { amount, money } from "./money";
import { categoryKey, budgetReview, mergeLimits } from "./allocations";
import "./envelopes.css";

export function Envelopes({
  allocations,
  rows,
  period,
  limit,
  commit,
  categoryNames,
  startLimits,
}) {
  const [mode, open] = useState(startLimits ? "list" : ""),
    [target, pick] = useState(null),
    [error, warn] = useState("");
  const caps = allocations[period] || [];
  const report = budgetReview(rows, period, caps);
  const prior = period ? monthKey(month(date(period + "-01"), -1)) : "";
  const merged = mergeLimits(caps, allocations[prior] || []);
  function store(list) {
    const next = { ...allocations, [period]: list };
    if (commit(rows, undefined, undefined, next)) {
      open("list");
      pick(null);
      warn("");
    }
  }
  function edit(c) {
    pick(c);
    warn("");
    open("edit");
  }
  function submit(e) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    try {
      const name = form.get("category").trim();
      const max = amount(form.get("max"));
      if (!name) throw Error("Enter a category.");
      if (max <= 0) throw Error("The limit must be positive.");
      const rest = caps.filter((c) => c.name !== target?.name);
      if (rest.some((c) => categoryKey(c.name) === categoryKey(name)))
        throw Error("This category already has a limit.");
      store([...rest, { name, limit: max }]);
    } catch (err) {
      warn(err.message);
    }
  }
  if (!period) return null;
  return (
    <>
      <button
        className="outline"
        onClick={() => open("list")}
        aria-label="Category limits"
      >
        <WalletCards />
        Limits
        {report.alerts.length > 0 && (
          <span className="dueBadge">{report.alerts.length}</span>
        )}
      </button>
      {mode && (
        <Modal
          title={
            mode === "list"
              ? "Category limits"
              : target
                ? "Edit limit"
                : "New category limit"
          }
          close={() => open("")}
        >
          {mode === "edit" ? (
            <form onSubmit={submit}>
              <small>{monthName(period)} · INR</small>
              <label>
                Category
                <input
                  aria-label="Budget category"
                  required
                  list="allocationOptions"
                  autoComplete="off"
                  name="category"
                  maxLength="90"
                  defaultValue={target?.name}
                  placeholder="Food, travel, bills…"
                />
                <datalist id="allocationOptions">
                  {categoryNames.map((n) => (
                    <option key={n}>{n}</option>
                  ))}
                </datalist>
              </label>
              <label>
                Limit in INR
                <input
                  name="max"
                  required
                  inputMode="decimal"
                  placeholder="0.00"
                  defaultValue={target ? (target.limit / 100).toFixed(2) : ""}
                />
              </label>
              <small>
                Alerts appear at 80% of the limit. Refunds reduce spending and
                income is excluded.
              </small>
              {error && <p role="alert">{error}</p>}
              <footer>
                {target && (
                  <Icon
                    icon={Trash2}
                    label="Remove limit"
                    onClick={() => {
                      if (
                        confirm(
                          "Remove this limit? Transactions will stay in your ledger.",
                        )
                      )
                        store(caps.filter((c) => c.name !== target.name));
                    }}
                  />
                )}
                <button type="button" onClick={() => open("list")}>
                  Back
                </button>
                <button className="primary">Save limit</button>
              </footer>
            </form>
          ) : (
            <div className="envelopeList">
              <div className="allocationBanner">
                <div className="eyebrow">{monthName(period)} · Allocated</div>
                <h2>{money(report.allocated)}</h2>
                {limit ? (
                  <>
                    <div className="meter">
                      <i
                        style={{
                          width:
                            Math.min(100, (100 * report.allocated) / limit) +
                            "%",
                        }}
                      />
                    </div>
                    <small>
                      {money(Math.abs(limit - report.allocated))}{" "}
                      {report.allocated > limit
                        ? "over your total budget"
                        : "left to allocate"}{" "}
                      · {money(limit)} budget
                    </small>
                  </>
                ) : (
                  <small>
                    Individual limits work without a monthly budget.
                  </small>
                )}
              </div>
              <header className="wrap">
                <b>
                  {report.alerts.length
                    ? report.alerts.length + " to review"
                    : caps.length
                      ? "All within limits"
                      : "Start with one category"}
                </b>
                <div className="line wrap">
                  {merged.length > caps.length && (
                    <button
                      className="outline"
                      onClick={() => store(merged)}
                      title="Keep existing limits and add missing categories"
                    >
                      <Copy />
                      Copy last month
                    </button>
                  )}
                  <button className="primary" onClick={() => edit(null)}>
                    <Plus />
                    Add limit
                  </button>
                </div>
              </header>
              <div className="capList">
                {report.categories.map((c) => (
                  <div
                    key={c.name}
                    className={
                      "capItem " +
                      (c.ratio >= 1 ? "over" : c.ratio >= 0.8 ? "near" : "safe")
                    }
                  >
                    <header>
                      <b>{c.name}</b>
                      <span>
                        {c.ratio >= 0.8 ? <TriangleAlert /> : <Check />}
                        {c.state}
                      </span>
                      <Icon
                        icon={Pencil}
                        label={"Edit limit for " + c.name}
                        onClick={() => edit(c)}
                      />
                    </header>
                    <div className="meter">
                      <i
                        style={{
                          width:
                            Math.min(100, Math.max(0, c.ratio * 100)) + "%",
                        }}
                      />
                    </div>
                    <header className="wrap">
                      <small>
                        {money(c.used)} of {money(c.limit)}
                      </small>
                      <small>
                        {money(Math.abs(c.remaining))}{" "}
                        {c.remaining < 0 ? "over" : "left"}
                      </small>
                    </header>
                  </div>
                ))}
              </div>
              <div className="line wrap">
                <small>Spending outside these categories</small>
                <div className="spacer" />
                <b>{money(report.outside)}</b>
              </div>
              <small>
                Includes all transactions in this month, even when the table is
                filtered. Limits follow category names and ignore
                capitalization.
              </small>
            </div>
          )}
        </Modal>
      )}
    </>
  );
}
