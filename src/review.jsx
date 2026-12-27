import React, { useMemo, useState } from "react";
import {
  Target,
  ArrowUpRight,
  CalendarDays,
  ChartSpline,
  CheckCheck,
  Clock3,
  Download,
  Flag,
  ArrowRight,
  ChevronRight,
  Timer,
  Sprout,
  Wallet,
  Clapperboard,
  Eye,
  EyeOff,
  TriangleAlert,
} from "lucide-react";
import { key, date, days, add, monday, fmt } from "./model";
import { durationText, periodText } from "./planning";
import { money } from "./money";
import {
  rollOptions,
  rollPatch,
  weekData,
  weekCSV,
  weekXLSX,
  targetPatch,
  goalLimits,
} from "./projects";
import { Arrows, Modal } from "./ui";

const caption = (day) => fmt(date(day), { month: "short", day: "numeric" });
const long = (day) =>
  fmt(date(day), { weekday: "long", month: "short", day: "numeric" });
const fields = [
  ["completed", "Tasks done", CheckCheck, "#6c5dd2", String],
  ["focus", "Focus time", Timer, "#12866d", durationText],
  ["booked", "Calendar", CalendarDays, "#3679c8", durationText],
  ["checked", "Habits met", Sprout, "#9e5ead", String],
  ["watched", "Watch logs", Clapperboard, "#ca6e36", String],
  ["spent", "Net spending", Wallet, "#bd526e", money],
];
function Roll({ data, report, close, rollover }) {
  const start = key(add(date(report.end), 1));
  const [ids, pick] = useState([]),
    [to, set] = useState(start),
    [error, fail] = useState("");
  const list = rollOptions(data, report.end);
  const links = new Map(data.events.map((e) => [e.taskId, e]));
  return (
    <Modal title="Carry tasks forward" close={close}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          try {
            if (rollover(rollPatch(data, report.end, ids, to))) close();
          } catch (e) {
            fail(e.message);
          }
        }}
      >
        <p>
          Choose unfinished tasks due by {caption(report.end)}. Only the
          deadline moves. Existing calendar blocks keep their original time.
        </p>
        <label>
          New deadline
          <input
            type="date"
            min={start}
            max={key(add(date(report.end), 7))}
            required
            value={to}
            onChange={(e) => set(e.target.value)}
          />
        </label>
        <label className="projectChoice">
          <input
            type="checkbox"
            checked={ids.length === list.length && !!list.length}
            onChange={(e) =>
              pick(e.target.checked ? list.map((t) => t.id) : [])
            }
          />
          Select all tasks
        </label>
        <div className="rollList">
          {list.map((t) => {
            const block = links.get(t.id);
            return (
              <label className="projectChoice" key={t.id}>
                <input
                  type="checkbox"
                  aria-label={"Carry " + t.title}
                  checked={ids.includes(t.id)}
                  onChange={(e) =>
                    pick(
                      e.target.checked
                        ? [...ids, t.id]
                        : ids.filter((id) => id !== t.id),
                    )
                  }
                />
                <span>
                  {t.title}
                  <small>
                    {t.project || "Inbox"} · Due {caption(t.due)}
                    {t.repeat !== "Once" ? " · " + t.repeat : ""}
                    {block ? " · Booked " + caption(block.date) : ""}
                  </small>
                </span>
              </label>
            );
          })}
        </div>
        {error && <small role="alert">{error}</small>}
        <footer>
          <button className="primary" disabled={!ids.length}>
            Move {ids.length} {ids.length === 1 ? "task" : "tasks"}
          </button>
        </footer>
      </form>
    </Modal>
  );
}
function DownloadReport({ report, prior, targets, close }) {
  const [finance, include] = useState(false);
  const panel = React.useRef(null);
  const [busy, wait] = useState(false),
    [error, fail] = useState("");
  async function download(excel = false) {
    wait(true);
    fail("");
    try {
      const blob = excel
        ? new Blob([await weekXLSX(report, prior, finance, targets)], {
            type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          })
        : new Blob([weekCSV(report, finance)], {
            type: "text/csv;charset=utf-8",
          });
      if (!panel.current) return;
      const a = document.createElement("a");
      a.download = "Weekly-review-" + report.start + (excel ? ".xlsx" : ".csv");
      a.href = URL.createObjectURL(blob);
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      close();
    } catch {
      fail("Could not build the report. Please try again.");
    } finally {
      wait(false);
    }
  }
  return (
    <Modal title="Export weekly report" close={close}>
      <div ref={panel} className="projectBooking">
        <h3>
          {caption(report.start)} – {caption(report.end)}
        </h3>
        <p>
          CSV includes seven daily totals. Excel also includes the prior week,
          changes and your targets. Both formats are unencrypted. Titles, notes,
          project names and journal entries stay out of this report.
        </p>
        <label className="projectChoice">
          <input
            type="checkbox"
            disabled={busy}
            checked={finance}
            onChange={(e) => include(e.target.checked)}
          />
          Include expense and income totals
        </label>
        {error && <strong role="alert">{error}</strong>}
        <div className="line wrap">
          <button
            className="outline"
            disabled={busy}
            onClick={() => download(false)}
          >
            <Download />
            Download CSV
          </button>
          <button
            className="primary"
            disabled={busy}
            onClick={() => download(true)}
          >
            <Download />
            {busy ? "Preparing…" : "Download Excel"}
          </button>
        </div>
      </div>
    </Modal>
  );
}
function Breakdown({ day, calendar, openTask, go, reveal }) {
  const events = [...day.plan.labels, ...day.plan.timed];
  return (
    <article className="atlasPanel breakdown">
      <div className="line">
        <h2>{long(day.day)}</h2>
        <div className="spacer" />
        <button className="outline" onClick={() => calendar(date(day.day))}>
          Open day
          <ArrowUpRight />
        </button>
      </div>
      {day.plan.doubleBooked && (
        <small className="line">
          <TriangleAlert />
          Overlapping bookings
        </small>
      )}
      <div className="reviewFacts">
        <span>
          <Timer />
          {durationText(day.focus)} focused
        </span>
        <span>
          <Clock3 />
          {durationText(day.booked)} booked
        </span>
      </div>
      <h3>Schedule</h3>
      {events.map((e, i) => (
        <button
          className="atlasRow"
          key={i}
          onClick={() => calendar(date(day.day))}
        >
          <CalendarDays />
          <span>
            {e.title}
            <small>{periodText(e)}</small>
          </span>
        </button>
      ))}
      {!events.length && <small>No scheduled events</small>}
      <h3>Completed tasks</h3>
      {day.tasks.map((t) => (
        <button key={t.id} className="atlasRow" onClick={() => openTask(t)}>
          <CheckCheck />
          <span>
            {t.title}
            <small>{t.project || "Inbox"}</small>
          </span>
        </button>
      ))}
      {!day.tasks.length && <small>No completions</small>}
      {day.habits.length > 0 && (
        <>
          <h3>Habits</h3>
          {day.habits.map((h, i) => (
            <button key={i} className="atlasRow" onClick={() => go("Habits")}>
              <Sprout />
              <span>{h.name}</span>
              <b>
                {h.count}/{h.goal}
              </b>
            </button>
          ))}
        </>
      )}
      {day.viewings.length > 0 && (
        <>
          <h3>WatchVault</h3>
          {day.viewings.map((v) => (
            <button
              key={v.id}
              className="atlasRow"
              onClick={() => go("WatchVault")}
            >
              <Clapperboard />
              <span>
                {v.name}
                <small>{v.label}</small>
              </span>
            </button>
          ))}
        </>
      )}
      {reveal && (
        <>
          <h3>Transactions</h3>
          <div className="reviewFacts">
            <span>In {money(day.income)}</span>
            <span>Out {money(day.spent)}</span>
          </div>
        </>
      )}
    </article>
  );
}
function GoalForm({ data, from, update, close }) {
  const [draft, set] = useState(data.reviewTargets?.[from] || {});
  const previous = data.reviewTargets?.[key(add(date(from), -7))];
  return (
    <Modal title="Weekly goals" close={close}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const values = Object.fromEntries(
            Object.keys(goalLimits).map((k) => [k, Number(draft[k] || 0)]),
          );
          if (update(targetPatch(data, from, values))) close();
        }}
      >
        <p>
          For the week of {caption(from)}. Leave a target empty or enter zero to
          remove it.
        </p>
        {Object.entries(goalLimits).map(([k, max], i) => (
          <label key={k}>
            {["Tasks to finish", "Focus minutes", "Habit goals to meet"][i]}
            <input
              type="number"
              min={0}
              max={max}
              step={1}
              placeholder="No goal"
              value={draft[k] ?? ""}
              onChange={(e) => set({ ...draft, [k]: e.target.value })}
            />
          </label>
        ))}
        <small>
          Each habit can count once per scheduled day. Targets apply only to
          this week.
        </small>
        <footer>
          {previous && (
            <button
              className="outline"
              type="button"
              onClick={() => set(previous)}
            >
              Copy prior goals
            </button>
          )}
          <button className="primary">Save goals</button>
        </footer>
      </form>
    </Modal>
  );
}
function Trend({ data, from, metric, label, format, go }) {
  const reports = useMemo(
    () =>
      Array.from({ length: 8 }, (_, i) =>
        weekData(data, add(date(from), (i - 7) * 7)),
      ),
    [from, data],
  );
  const values = reports.map((r) => r.totals[metric]);
  const low = Math.min(0, ...values),
    high = Math.max(1, ...values);
  const x = (i) => 40 + i * 80,
    y = (v) => 135 - (116 * (v - low)) / (high - low);
  const path = values
    .map((v, i) => (i ? "L" : "M") + x(i) + " " + y(v))
    .join(" ");
  const area = path + " L600 " + y(0) + " L40 " + y(0) + " Z";
  return (
    <div className="trendView">
      <svg
        viewBox="0 0 640 156"
        aria-label={label + " over eight weeks"}
        role="img"
      >
        <defs>
          <linearGradient id="weeklyFill" x1="0" y1="0" x2="0" y2="1">
            <stop stopColor="var(--project)" stopOpacity=".26" />
            <stop offset="1" stopColor="var(--project)" stopOpacity=".02" />
          </linearGradient>
        </defs>
        {[19, 48, 77, 106, 135].map((n) => (
          <path
            key={n}
            d={"M0 " + n + "h640"}
            stroke="var(--line)"
            strokeDasharray="4 4"
          />
        ))}
        <path d={"M0 " + y(0) + "h640"} stroke="var(--dim)" opacity=".35" />
        <path d={area} fill="url(#weeklyFill)" />
        <path
          d={path}
          fill="none"
          stroke="var(--project)"
          strokeLinejoin="round"
          strokeWidth="3.5"
        />
        {values.map((v, i) => (
          <circle
            key={i}
            cx={x(i)}
            cy={y(v)}
            r={i === 7 ? 6 : 4.5}
            fill="var(--paper)"
            stroke="var(--project)"
            strokeWidth="3"
          />
        ))}
      </svg>
      <div>
        {reports.map((r, i) => (
          <button
            key={r.start}
            aria-label={"Review week of " + r.start}
            title={
              caption(r.start) +
              " – " +
              caption(r.end) +
              " · " +
              format(values[i])
            }
            onClick={() => go(r.start)}
          >
            <strong>{format(values[i])}</strong>
            <small>{caption(r.start)}</small>
          </button>
        ))}
      </div>
      <small>
        Each point starts on Monday. Choose a week below the chart to see its
        days.
      </small>
    </div>
  );
}

export function Review(props) {
  const { data, today, now, go } = props;
  const [stamp, jump] = useState(today),
    [metric, measure] = useState("completed"),
    [modal, show] = useState(""),
    [finance, reveal] = useState(false);
  const [trend, toggleTrend] = useState(false);
  const from = key(monday(date(stamp)));
  const [report, prior] = useMemo(
    () => [weekData(data, date(from)), weekData(data, add(date(from), -7))],
    [data, from],
  );
  const targets = data.reviewTargets?.[from];
  const current = key(monday(now)) === from;
  const day = report.week.find((v) => v.day === stamp);
  const stats = fields.filter(([k]) => k !== "spent" || finance);
  const [, label, , color, format] =
    stats.find(([k]) => k === metric) || stats[0];
  const max = Math.max(
    1,
    ...[...report.week, ...prior.week].map((d) => Math.abs(d[metric])),
  );
  const pending = rollOptions(data, report.end);
  const close = () => show("");
  return (
    <section
      className="content atlas reviewPage"
      style={{ "--project": color }}
    >
      <header className="line wrap atlasHeader">
        <div>
          <h1>Weekly review</h1>
          <small>Monday – Sunday · Local activity</small>
        </div>
        <div className="spacer" />
        <button className="outline" onClick={() => show("goals")}>
          <Target />
          Weekly goals
        </button>
        <button
          className="outline"
          aria-pressed={finance}
          onClick={() => {
            if (metric === "spent") measure("completed");
            reveal(!finance);
          }}
        >
          {finance ? <EyeOff /> : <Eye />}
          {finance ? "Hide spending" : "Show spending"}
        </button>
        <button className="outline" onClick={() => show("export")}>
          <Download />
          Export report
        </button>
        <button className="primary" onClick={() => go("Week planner")}>
          Plan week
          <ArrowRight />
        </button>
      </header>
      <div className="line wrap atlasTools">
        <Arrows
          move={(n) => {
            const next = key(add(date(stamp), 7 * n));
            if (next >= "1900-01-01" && next <= "9998-12-31") jump(next);
          }}
        />
        <h2>
          {caption(from)}
          {from.slice(0, 4) !== report.end.slice(0, 4)
            ? ", " + from.slice(0, 4)
            : ""}{" "}
          – {caption(report.end)}, {report.end.slice(0, 4)}
        </h2>
        <button
          className="outline"
          disabled={current && stamp === today}
          onClick={() => jump(today)}
        >
          This week
        </button>
        <div className="spacer" />
        <input
          type="date"
          aria-label="Review a date"
          value={stamp}
          min="1900-01-01"
          max="9998-12-31"
          onChange={(e) => {
            if (e.target.value && e.target.validity.valid) jump(e.target.value);
          }}
        />
      </div>
      <div className="reviewMetrics">
        {stats.map(([k, title, I, c, render]) => {
          const value = report.totals[k],
            diff = value - prior.totals[k];
          return (
            <button
              key={k}
              aria-pressed={metric === k}
              style={{ "--project": c }}
              onClick={() => measure(k)}
            >
              <span>
                <I />
                {title}
              </span>
              <strong>
                {render(value)}
                {k === "checked" && <small> / {report.totals.scheduled}</small>}
              </strong>
              <small>
                {diff
                  ? (diff > 0 ? "+" : "−") + render(Math.abs(diff))
                  : "No change"}{" "}
                vs prior week
              </small>
            </button>
          );
        })}
      </div>
      {targets && (
        <div className="goalBands">
          {stats
            .filter(([k]) => targets[k])
            .map(([k, title, I, c, render]) => {
              const value = report.totals[k],
                goal = targets[k],
                met = value >= goal;
              return (
                <button
                  key={k}
                  style={{ "--project": c }}
                  onClick={() => measure(k)}
                >
                  <span className="line">
                    <I />
                    {title}
                    <span className="spacer" />
                    <small>
                      {met ? "Goal met" : render(goal - value) + " left"}
                    </small>
                  </span>
                  <div className="projectTrack">
                    <span
                      style={{
                        width: Math.min(100, (value / goal) * 100) + "%",
                      }}
                    />
                  </div>
                  <small>
                    {render(value)} of {render(goal)}
                  </small>
                </button>
              );
            })}
        </div>
      )}
      <div className="atlasColumns">
        <div className="atlasStack">
          <article className="atlasPanel">
            <div className="line wrap">
              <h2>{label}</h2>
              <div className="spacer" />
              <button
                className="outline"
                aria-pressed={trend}
                onClick={() => toggleTrend(!trend)}
              >
                <ChartSpline />
                {trend ? "Daily comparison" : "8-week trend"}
              </button>
            </div>
            {trend ? (
              <Trend
                {...{ data, from, metric, label, format }}
                go={(start) => {
                  jump(start);
                  toggleTrend(false);
                }}
              />
            ) : (
              <>
                <small className="chartLegend">
                  <i />
                  Selected week <i />
                  Prior week
                </small>
                <div className="reviewGraph">
                  {report.week.map((d, i) => {
                    const priorValue = prior.week[i][metric];
                    return (
                      <button
                        key={d.day}
                        aria-pressed={stamp === d.day}
                        onClick={() => jump(d.day)}
                        aria-label={"Inspect " + d.day}
                        aria-description={
                          label +
                          " " +
                          format(d[metric]) +
                          ", prior week " +
                          format(priorValue)
                        }
                        title={
                          long(d.day) +
                          " · " +
                          format(d[metric]) +
                          " · Previous " +
                          format(priorValue)
                        }
                      >
                        <b>{format(d[metric])}</b>
                        <div>
                          <span
                            style={{
                              height: (Math.abs(d[metric]) * 100) / max + "%",
                            }}
                          />
                          <span
                            style={{
                              height: (Math.abs(priorValue) * 100) / max + "%",
                            }}
                          />
                        </div>
                        <small>
                          {fmt(date(d.day), { weekday: "short" })}{" "}
                          {+d.day.slice(-2)}
                        </small>
                      </button>
                    );
                  })}
                </div>
                <small className="reviewHelp">
                  {metric === "booked"
                    ? "Overlapping times count once. All-day labels are excluded."
                    : metric === "spent"
                      ? "Net expenses after refunds. Heights represent absolute amounts."
                      : metric === "checked"
                        ? "Each scheduled habit counts once when its daily goal is met."
                        : metric === "watched"
                          ? "Counts movies and episodes logged through progress updates."
                          : metric === "focus"
                            ? "Completed focus sessions in minutes."
                            : "Completed tasks are grouped by completion date."}{" "}
                  Both columns cover full weeks.
                </small>
              </>
            )}
          </article>
          <article className="atlasPanel">
            <div className="line wrap">
              <h2>Unfinished tasks</h2>
              <div className="spacer" />
              <button
                className="outline"
                disabled={!pending.length}
                onClick={() => show("roll")}
              >
                Carry forward
                <ArrowRight />
              </button>
            </div>
            <small>
              {pending.length} currently open with deadlines through{" "}
              {caption(report.end)}
            </small>
            {pending.slice(0, 5).map((t) => (
              <button
                key={t.id}
                className="atlasRow"
                onClick={() => props.openTask(t)}
              >
                <Flag />
                <span>
                  {t.title}
                  <small>{t.project || "Inbox"}</small>
                </span>
                <small>{caption(t.due)}</small>
                <ChevronRight />
              </button>
            ))}
          </article>
        </div>
        <Breakdown {...props} day={day} reveal={finance} />
      </div>
      {modal === "goals" && (
        <GoalForm {...{ data, from, close }} update={props.update} />
      )}
      {modal === "roll" && <Roll {...props} report={report} close={close} />}
      {modal === "export" && (
        <DownloadReport {...{ report, prior, targets, close }} />
      )}
    </section>
  );
}
