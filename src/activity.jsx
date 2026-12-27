import React, { useState } from "react";
import {
  History,
  Trash2,
  Search,
  Wallet,
  ArrowUpRight,
  ArrowDownLeft,
} from "lucide-react";
import { Modal, Icon } from "./ui";
import { date, fmt } from "./model";
import { row } from "./money";
import { durationText } from "./planning";
import "./activity.css";

export function HistoryButton({ data, update }) {
  const [open, show] = useState(false),
    [query, search] = useState(""),
    [month, pick] = useState("");
  const logs = data.viewings || [];
  const months = [...new Set(logs.map((v) => v.day.slice(0, 7)))]
    .sort()
    .reverse();
  const list = logs.filter(
    (v) =>
      v.day.startsWith(month) &&
      v.name.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const sum = (k) => list.reduce((n, v) => n + v[k], 0);
  return (
    <>
      <button className="outline" onClick={() => show(true)}>
        <History />
        Watch history
      </button>
      {open && (
        <Modal title="Watch history" close={() => show(false)}>
          <div className="watchLog">
            <div className="line wrap">
              <div className="finder">
                <Search />
                <input
                  type="search"
                  aria-label="Search history"
                  placeholder="Find a title"
                  value={query}
                  onChange={(e) => search(e.target.value)}
                />
              </div>
              <select
                aria-label="History month"
                value={month}
                onChange={(e) => pick(e.target.value)}
              >
                <option value="">All months</option>
                {months.map((m) => (
                  <option key={m} value={m}>
                    {fmt(date(m + "-01"), { month: "long", year: "numeric" })}
                  </option>
                ))}
              </select>
            </div>
            <div className="logTotals">
              <div>
                <small>Movies & episodes</small>
                <b>{sum("count")}</b>
              </div>
              <div>
                <small>Known runtime</small>
                <b>{durationText(sum("minutes"))}</b>
              </div>
              <div>
                <small>Days watched</small>
                <b>{new Set(list.map((v) => v.day)).size}</b>
              </div>
            </div>
            {!list.length && (
              <p>
                {logs.length
                  ? "No matches for this filter."
                  : "Log a movie or episode to start your history. Editing a title’s details won’t create a viewing."}
              </p>
            )}
            {list.map((v, i) => (
              <React.Fragment key={v.id}>
                {list[i - 1]?.day !== v.day && (
                  <div className="eyebrow">
                    {fmt(date(v.day), {
                      weekday: "long",
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </div>
                )}
                <div className="logItem">
                  <div>
                    <b>{v.name}</b>
                    <small>
                      {v.label}
                      {v.rewatch ? " · Rewatch" : ""}
                    </small>
                  </div>
                  <small>
                    {v.minutes ? durationText(v.minutes) : "No runtime"}
                  </small>
                  <Icon
                    label={"Remove viewing of " + v.name}
                    icon={Trash2}
                    onClick={() => {
                      if (
                        confirm(
                          "Remove this history entry? Current progress will stay the same.",
                        )
                      ) {
                        const viewings = logs.filter((x) => x.id !== v.id);
                        if (
                          update({ viewings }) &&
                          !viewings.some((x) => x.day.startsWith(month))
                        )
                          pick("");
                      }
                    }}
                  />
                </div>
              </React.Fragment>
            ))}
          </div>
        </Modal>
      )}
    </>
  );
}

export function QuickEntry({ data, update, today, close }) {
  const [kind, choose] = useState("Expense"),
    [err, error] = useState(""),
    [value, type] = useState("");
  function submit(e) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget));
    try {
      const entry = row([
        f.day,
        f.label.trim(),
        f.category.trim(),
        f.payment.trim(),
        value,
        kind,
      ]);
      if (update({ rows: [...data.rows, entry] })) close();
    } catch (e) {
      error(e.message);
    }
  }
  const values = (k) => [
    ...new Set(data.rows.map((r) => r[k]).filter(Boolean)),
  ];
  const recent = data.rows
    .filter((r) => (r.kind || "Expense") === kind)
    .slice(-1)[0];
  return (
    <Modal title="Quick transaction" close={close}>
      <form className="quickMoney" onSubmit={submit}>
        <div className="pair">
          {["Expense", "Income"].map((k) => (
            <button
              key={k}
              className={kind === k ? "active" : "outline"}
              type="button"
              aria-pressed={kind === k}
              onClick={() => {
                choose(k);
                error("");
              }}
            >
              {k === "Expense" ? <ArrowUpRight /> : <ArrowDownLeft />}
              {k}
            </button>
          ))}
        </div>
        <label>
          Amount in INR
          <input
            name="value"
            required
            inputMode="decimal"
            placeholder="0.00"
            value={value}
            onChange={(e) => type(e.target.value)}
          />
        </label>
        <label>
          Description
          <input
            required
            name="label"
            maxLength="180"
            placeholder={
              kind === "Expense"
                ? "Lunch, fuel, groceries…"
                : "Salary, freelance…"
            }
          />
        </label>
        <div className="pair" key={kind}>
          {["category", "payment"].map((k) => (
            <label key={k}>
              {k === "category" ? "Category" : "Payment"}
              <input
                name={k}
                aria-label={k === "category" ? "Category" : "Payment"}
                list={k + "Options"}
                defaultValue={
                  recent?.[k] || (k === "category" ? "Other" : "UPI")
                }
              />
              <datalist id={k + "Options"}>
                {values(k).map((v) => (
                  <option value={v} key={v} />
                ))}
              </datalist>
            </label>
          ))}
        </div>
        <label>
          Date
          <input type="date" required name="day" defaultValue={today} />
        </label>
        {kind === "Expense" && (
          <small>Enter a negative amount for a refund.</small>
        )}
        {err && <p role="alert">{err}</p>}
        <button className="primary">
          <Wallet />
          Save transaction
        </button>
      </form>
    </Modal>
  );
}
