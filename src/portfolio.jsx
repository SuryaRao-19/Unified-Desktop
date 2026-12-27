import React, { useState } from "react";
import {
  Wallet,
  ArrowLeftRight,
  Plus,
  Target,
  Landmark,
  Trash2,
  Pencil,
  CreditCard,
  ArrowUpRight,
  ArrowDownRight,
  ChartPie,
  ChartColumn,
  TrendingUp,
  CalendarClock,
  Check,
} from "lucide-react";
import { Icon, Modal, Select } from "./ui";
import { amount, money } from "./money";
import { key, date, fmt } from "./model";
import {
  accountBalance,
  loanInfo,
  forecast,
  pivot,
  outliers,
  statementDate,
} from "./wealth";
import { kindOf } from "./ledger";
const titles = {
  accounts: "account",
  goals: "goal",
  loans: "loan",
  transfers: "transfer",
};
const today = () => key(new Date());
const short = (d) =>
  fmt(date(d), { month: "short", day: "numeric", year: "numeric" });
function Editor({ type, w, save, close, old, rows }) {
  const [err, error] = useState(""),
    [account, choose] = useState(old?.type || "Bank");
  function submit(e) {
    e.preventDefault();
    const values = Object.fromEntries(new FormData(e.target));
    const name = values.name?.trim();
    const next = {
      id: old?.id || crypto.randomUUID(),
      name,
      date: values.date,
    };
    try {
      if (type !== "transfers" && !name) throw Error("Choose a name.");
      if (type === "accounts") {
        if (
          w.accounts.some(
            (a) =>
              a.id !== next.id && a.name.toLowerCase() === name.toLowerCase(),
          )
        )
          throw Error("That account already exists.");
        Object.assign(next, {
          type: account,
          opening: amount(values.opening),
          cycle: Number(values.cycle || 1),
          limit: amount(values.limit || 0),
        });
      }
      if (type === "transfers") {
        if (values.from === values.to)
          throw Error("Choose two different accounts.");
        Object.assign(next, {
          from: values.from,
          to: values.to,
          amount: amount(values.amount),
        });
      }
      if (type === "goals")
        Object.assign(next, {
          saved: amount(values.saved),
          target: amount(values.target),
        });
      if (type === "loans")
        Object.assign(next, {
          principal: amount(values.principal),
          term: +values.term,
          rate: +values.rate,
          paid: +values.paid,
        });
      if (type === "loans" && next.paid > next.term)
        throw Error("Paid instalments cannot exceed the term.");
      if (
        save({
          ...w,
          [type]: old
            ? w[type].map((v) => (v.id === old.id ? next : v))
            : [...w[type], next],
        })
      )
        close();
    } catch (e) {
      error(e.message);
    }
  }
  const value = (label, k, initial = 0, min = 0) => (
    <label>
      {label}
      <input
        name={k}
        type="number"
        step=".01"
        min={min}
        required
        defaultValue={old ? old[k] / 100 : initial}
      />
    </label>
  );
  const due = (label) => (
    <label>
      {label}
      <input
        type="date"
        name="date"
        required
        defaultValue={old?.date || today()}
      />
    </label>
  );
  return (
    <Modal title={(old ? "Edit " : "New ") + titles[type]} close={close}>
      <form onSubmit={submit}>
        {type !== "transfers" && (
          <label>
            Name
            <input
              name="name"
              maxLength={48}
              required
              readOnly={type === "accounts" && !!old}
              defaultValue={old?.name}
              list={type === "accounts" ? "paymentNames" : undefined}
            />
          </label>
        )}
        {type === "accounts" && (
          <>
            <datalist id="paymentNames">
              {[...new Set(rows.map((r) => r.payment))].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </datalist>
            <label>
              Account type
              <Select
                options={["Bank", "Cash", "Wallet", "Credit card"]}
                value={account}
                onChange={(e) => choose(e.target.value)}
              />
            </label>
            {value("Opening balance in INR", "opening", 0, -999999999999)}
            <small>
              Ledger rows with this exact Payment name count toward the balance.
              Enter the balance before the first row. Use a negative balance for
              card debt.
            </small>
            {account === "Credit card" && (
              <div className="pair">
                {value("Credit limit", "limit")}
                <label>
                  Statement day
                  <input
                    type="number"
                    name="cycle"
                    min="1"
                    max="31"
                    defaultValue={old?.cycle || 1}
                    required
                  />
                </label>
              </div>
            )}
          </>
        )}
        {type === "transfers" && (
          <>
            <div className="pair">
              {["from", "to"].map((k, i) => (
                <label key={k}>
                  {i ? "To account" : "From account"}
                  <select name={k} defaultValue={old?.[k] || w.accounts[i].id}>
                    {w.accounts.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
            {value("Transfer amount", "amount", "", 0.01)}
            {due("Transfer date")}
            <small>
              Transfers move money between your accounts without creating income
              or spending.
            </small>
          </>
        )}
        {type === "goals" && (
          <>
            <div className="pair">
              {value("Target amount", "target", "", 0.01)}
              {value("Saved so far", "saved")}
            </div>
            {due("Target date")}
            <small>
              Goals track savings already included in your accounts.
            </small>
          </>
        )}
        {type === "loans" && (
          <>
            <div className="pair">
              {value("Loan principal", "principal", "", 0.01)}
              <label>
                Annual interest (%)
                <input
                  name="rate"
                  type="number"
                  min="0"
                  max="100"
                  step=".01"
                  defaultValue={old?.rate || 0}
                  required
                />
              </label>
            </div>
            <div className="pair">
              <label>
                Term in months
                <input
                  type="number"
                  min="1"
                  max="600"
                  name="term"
                  required
                  defaultValue={old?.term || 12}
                />
              </label>
              <label>
                Instalments paid
                <input
                  type="number"
                  min="0"
                  max="600"
                  name="paid"
                  defaultValue={old?.paid || 0}
                  required
                />
              </label>
            </div>
            {due("First EMI date")}
            <small>
              Fixed-rate reducing balance estimate. Record payments in the
              ledger separately. Avoid duplicating this EMI in Bills.
            </small>
          </>
        )}
        {err && <small role="alert">{err}</small>}
        <footer>
          <button className="primary">Save {titles[type]}</button>
        </footer>
      </form>
    </Modal>
  );
}
export function Portfolio({ w, save, rows, bills, showLedger }) {
  const [form, open] = useState(null),
    day = today();
  const balance = (a) => accountBalance(w, a, rows, day);
  const liquid = w.accounts.reduce((n, a) => n + balance(a), 0);
  const debt = w.loans.reduce((n, l) => n + loanInfo(l).remaining, 0);
  const unlinked = rows.filter(
    (r) => !w.accounts.some((a) => a.name === r.payment),
  );
  const outlook = forecast(rows, bills, w.loans, day);
  const name = (id) => w.accounts.find((a) => a.id === id)?.name;
  const start = (type, old) => open({ type, old });
  const controls = (type, v) => (
    <div className="line">
      <Icon
        icon={Pencil}
        label={"Edit " + (v.name || "transfer")}
        onClick={() => start(type, v)}
      />
      <Icon
        icon={Trash2}
        label={"Remove " + (v.name || "transfer")}
        disabled={
          type === "accounts" &&
          w.transfers.some((t) => t.to === v.id || t.from === v.id)
        }
        onClick={() => {
          if (
            confirm(
              "Remove this " +
                titles[type] +
                "? Ledger transactions stay in place.",
            )
          )
            save({ ...w, [type]: w[type].filter((x) => x.id !== v.id) });
        }}
      />
    </div>
  );
  return (
    <div className="assetsPage">
      <div className="worthHero">
        <div>
          <small>Tracked net worth</small>
          <h2>{money(liquid - debt)}</h2>
          <span>Account balances less outstanding loans</span>
        </div>
        <div>
          <Wallet />
          <small>Accounts</small>
          <b>{money(liquid)}</b>
        </div>
        <div>
          <Landmark />
          <small>Loan balance</small>
          <b>{money(debt)}</b>
        </div>
        <div>
          <TrendingUp />
          <small>30-day net flow</small>
          <b>{money(outlook.net)}</b>
        </div>
      </div>
      <div className="assetColumns">
        <div className="accountStack">
          <section className="assetCard">
            <header>
              <h3>
                <Wallet />
                Accounts
              </h3>
              <div className="spacer" />
              <button
                className="outline"
                disabled={w.accounts.length < 2}
                onClick={() => start("transfers")}
              >
                <ArrowLeftRight />
                Transfer
              </button>
              <button className="primary" onClick={() => start("accounts")}>
                <Plus />
                Add account
              </button>
            </header>
            {unlinked.length > 0 && (
              <small>
                {unlinked.length} ledger rows are outside tracked balances.
                Match the account name to the Payment column.
              </small>
            )}
            {!w.accounts.length && (
              <p>
                Connect your ledger by naming an account after a payment method
                such as UPI, Cash or Card.
              </p>
            )}
            {w.accounts.map((a) => {
              const total = balance(a),
                card = a.type === "Credit card",
                cutoff = statementDate(a, day);
              return (
                <div key={a.id} className="assetRow">
                  <div className="moneyGlyph">
                    {card ? <CreditCard /> : <Landmark />}
                  </div>
                  <div className="stretch">
                    <b>{a.name}</b>
                    <small>
                      {a.type}
                      {card
                        ? " · " + money(a.limit + total) + " available"
                        : ""}
                    </small>
                    {card && (
                      <small>
                        Debt at {short(cutoff)} close ·{" "}
                        {money(
                          Math.max(0, -accountBalance(w, a, rows, cutoff)),
                        )}
                      </small>
                    )}
                  </div>
                  <button
                    title="View ledger"
                    onClick={() => showLedger(a.name)}
                  >
                    {money(total)}
                    <ArrowUpRight />
                  </button>
                  {controls("accounts", a)}
                </div>
              );
            })}
            {w.transfers.length > 0 && (
              <>
                <h4>Transfer history</h4>
                {w.transfers.map((t) => (
                  <div className="assetRow" key={t.id}>
                    <div className="stretch">
                      {name(t.from)} → {name(t.to)}
                      <small>{short(t.date)}</small>
                    </div>
                    {money(t.amount)}
                    {controls("transfers", t)}
                  </div>
                ))}
              </>
            )}
          </section>
          <section className="assetCard">
            <header>
              <h3>
                <Target />
                Savings goals
              </h3>
              <button onClick={() => start("goals")} className="outline">
                <Plus />
                Add goal
              </button>
            </header>
            {!w.goals.length && (
              <p>
                Set aside money for an emergency fund, a new laptop or a trip.
              </p>
            )}
            {w.goals.map((g) => (
              <div className="assetRow" key={g.id}>
                <div className="stretch">
                  <b>
                    {g.name} · {Math.round((100 * g.saved) / g.target)}%
                  </b>
                  <small>
                    {money(g.saved)} of {money(g.target)} by {short(g.date)}
                  </small>
                  <div className="progressLine">
                    <span
                      style={{
                        width: Math.min(100, (100 * g.saved) / g.target) + "%",
                      }}
                    />
                  </div>
                </div>
                {controls("goals", g)}
              </div>
            ))}
          </section>
          <section className="assetCard">
            <header>
              <h3>
                <Landmark />
                Loans & EMI
              </h3>
              <button className="outline" onClick={() => start("loans")}>
                <Plus />
                Add loan
              </button>
            </header>
            {!w.loans.length && (
              <p>Estimate instalments, remaining principal and interest.</p>
            )}
            {w.loans.map((l) => {
              const a = loanInfo(l);
              return (
                <div className="assetRow" key={l.id}>
                  <div className="stretch">
                    <b>
                      {l.name} · {money(a.emi)} / month
                    </b>
                    <small>
                      {l.paid} of {l.term} paid · {money(a.remaining)} left
                    </small>
                    <small>
                      Total interest {money(a.interest)} ·{" "}
                      {a.next ? "Next " + short(a.next) : "Paid off"}
                    </small>
                  </div>
                  {controls("loans", l)}
                </div>
              );
            })}
          </section>
        </div>
        <div className="accountStack">
          <section className="assetCard">
            <header>
              <h3>
                <CalendarClock />
                Next 30 days
              </h3>
            </header>
            <small>
              Known cash flow through {short(outlook.end)} · all payments
            </small>
            <h2>{money(outlook.net)}</h2>
            {[
              ["Scheduled income", outlook.actual.income],
              ["Planned expenses", outlook.actual.spent],
              ["Bills & EMI", outlook.committed],
            ].map(([label, value]) => (
              <div className="assetRow" key={label}>
                <span className="stretch">{label}</span>
                <b>{money(value)}</b>
              </div>
            ))}
            <small>
              Includes overdue commitments and future ledger rows. Record each
              cost once. The forecast excludes unrecorded income.
            </small>
            {outlook.payments.slice(0, 18).map((p, i) => (
              <div key={i} className="assetRow">
                <div className="stretch">
                  {p.label}
                  <small>
                    {short(p.date)}
                    {p.date < day ? " · Overdue" : ""}
                  </small>
                </div>
                {money(p.amount)}
              </div>
            ))}
          </section>
          <section className="assetCard">
            <h3>
              <ArrowLeftRight />
              Shared expenses
            </h3>
            <small>Reimbursements outstanding</small>
            <h2>
              {money(
                rows.reduce(
                  (n, r) =>
                    n + (r.split && !r.split.settled ? r.split.owed : 0),
                  0,
                ),
              )}
            </h2>
            {rows
              .filter((r) => r.split && !r.split.settled)
              .map((r) => (
                <div className="assetRow" key={r.id}>
                  <div className="stretch">
                    {r.split.with}
                    <small>{r.label}</small>
                  </div>
                  {money(r.split.owed)}
                </div>
              ))}
            <small>
              Use the paperclip on a ledger row to split an expense or settle
              it.
            </small>
          </section>
        </div>
      </div>
      {form && (
        <Editor {...form} {...{ w, save, rows }} close={() => open(null)} />
      )}
    </div>
  );
}
export function Reports({ filtered, rows }) {
  const [dimension, change] = useState("Category"),
    [chart, style] = useState("Bars"),
    [metric, measure] = useState("spent");
  const groups = pivot(filtered, dimension);
  const total = groups.reduce((n, g) => n + Math.max(0, g[metric]), 0);
  const max = Math.max(1, ...groups.map((v) => Math.abs(v[metric])));
  const alerts = outliers(rows).filter((r) => filtered.includes(r));
  const colors = [
    "#6959d2",
    "#269882",
    "#4481cd",
    "#e2904b",
    "#c65380",
    "#768a48",
  ];
  let cursor = 0;
  const stops = groups
    .map((g, i) => {
      const a = cursor;
      cursor += (100 * Math.max(0, g[metric])) / (total || 1);
      return colors[i % 6] + " " + a + "% " + cursor + "%";
    })
    .join(",");
  return (
    <div className="assetColumns">
      <section className="assetCard">
        <header className="wrap">
          <h3>
            <ChartColumn />
            Pivot report
          </h3>
          <div className="line wrap">
            <Select
              aria-label="Group rows"
              value={dimension}
              onChange={(e) => change(e.target.value)}
              options={["Category", "Payment", "Month"]}
            />
            <select
              aria-label="Chart measure"
              value={metric}
              onChange={(e) => measure(e.target.value)}
            >
              <option value="spent">Expenses</option>
              <option value="income">Income</option>
              <option value="count">Count</option>
            </select>
            <Select
              aria-label="Chart type"
              value={chart}
              onChange={(e) => style(e.target.value)}
              options={["Bars", "Ring"]}
            />
          </div>
        </header>
        <small>
          {filtered.length} visible ledger rows · Change month and filters in
          Ledger
        </small>
        {chart === "Ring" && total > 0 && (
          <div
            className="reportRing"
            style={{ background: "conic-gradient(" + stops + ")" }}
          >
            <div>{metric === "count" ? total : money(total)}</div>
          </div>
        )}
        {chart === "Ring" && (
          <small>Shares include positive groups only.</small>
        )}
        {groups.map((g, i) => (
          <div
            key={g.name}
            className="pivotRow"
            style={{ "--series": colors[i % 6] }}
          >
            <header>
              <b>{g.name}</b>
              <strong>{metric === "count" ? g.count : money(g[metric])}</strong>
            </header>
            {chart === "Bars" && (
              <div className="progressLine">
                <span
                  style={{ width: (100 * Math.abs(g[metric])) / max + "%" }}
                />
              </div>
            )}
            <small>
              {g.count} rows · In {money(g.income)} · Out {money(g.spent)} · Net{" "}
              {money(g.balance)}
            </small>
          </div>
        ))}
        {!filtered.length && (
          <p>Add ledger rows or change the filters to build a chart.</p>
        )}
      </section>
      <section className="assetCard">
        <h3>
          <ChartPie />
          Spending to review
        </h3>
        <small>
          At least 3× the median of three or more previous positive expenses in
          the category.
        </small>
        {!alerts.length && <p>No unusual transactions in this selection.</p>}
        {alerts.map((r) => (
          <div className="assetRow" key={r.id}>
            <div className="stretch">
              {r.label}
              <small>
                {short(r.date)} · Typical {money(r.median)}
              </small>
            </div>
            <b>{money(r.amount)}</b>
          </div>
        ))}
      </section>
    </div>
  );
}
