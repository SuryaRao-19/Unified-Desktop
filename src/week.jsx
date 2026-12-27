import React, { useState } from "react";
import {
  CalendarPlus,
  Plus,
  ArrowRight,
  ArrowLeft,
  Check,
  Clock3,
  SlidersHorizontal,
  ChevronRight,
  CalendarRange,
  RotateCcw,
  AlertTriangle,
  X,
  CalendarDays,
  Sunrise,
} from "lucide-react";
import { Modal, Icon } from "./ui";
import { date, key, fmt, time, minutes, clock, add } from "./model";
import { blockFor, dueLabel, freshTask, projectColor } from "./work";
import { durationText } from "./planning";
import {
  alternatives,
  candidates,
  defaultWeek,
  propose,
  validWeek,
  verifyPlan,
  weekWindows,
} from "./week.js";
import "./week.css";

const showDay = (stamp) =>
  fmt(date(stamp), { month: "short", weekday: "short", day: "numeric" });
const sum = (array, f) => array.reduce((n, v) => n + f(v), 0);
function Rules({ w, set, close }) {
  const [draft, edit] = useState(w);
  return (
    <Modal title="Planning preferences" close={close}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (validWeek(draft)) {
            set(draft);
            close();
          }
        }}
      >
        <div className="pair">
          {["start", "end"].map((k) => (
            <label key={k}>
              {k === "start" ? "Start work" : "Finish work"}
              <input
                type="time"
                required
                value={time(draft[k])}
                onChange={(e) => {
                  if (e.target.value)
                    edit({ ...draft, [k]: minutes(e.target.value) });
                }}
              />
            </label>
          ))}
        </div>
        <label>
          Break between blocks
          <select
            aria-label="Break between blocks"
            value={draft.buffer}
            onChange={(e) => edit({ ...draft, buffer: +e.target.value })}
          >
            {[0, 5, 10, 15, 30].map((n) => (
              <option key={n} value={n}>
                {n ? n + " minutes" : "No break"}
              </option>
            ))}
          </select>
        </label>
        {["balance", "weekends", "afterDue"].map((k, i) => (
          <label className="checkLine" key={k}>
            <input
              type="checkbox"
              checked={draft[k]}
              onChange={(e) => edit({ ...draft, [k]: e.target.checked })}
            />
            {
              [
                "Spread work across days",
                "Include Saturdays and Sundays",
                "Allow blocks after the due date",
              ][i]
            }
          </label>
        ))}
        <small>
          Breaks leave space around timed appointments. All-day labels do not
          reserve time. Your preferences are saved with the plan.
        </small>
        {!validWeek(draft) && (
          <p role="alert">The finish time must be after the start time.</p>
        )}
        <footer>
          <button type="button" onClick={() => edit(defaultWeek)}>
            Restore defaults
          </button>
          <button className="primary" disabled={!validWeek(draft)}>
            Apply preferences
          </button>
        </footer>
      </form>
    </Modal>
  );
}
function Adjust({ data, task, block, blocks, from, w, now, close, move }) {
  const options = alternatives(data, task, blocks, from, w, now);
  const [day, select] = useState(block.date),
    [start, set] = useState(block.start);
  const valid = options.some(
    (o) => o.date === day && start >= o.start && start <= o.last,
  );
  return (
    <Modal title="Move proposed block" close={close}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (valid) move(blockFor(task, day, start));
        }}
      >
        <h3>
          {task.title} · {durationText(task.estimate)}
        </h3>
        <div className="pair">
          <label>
            Proposed date
            <input
              required
              type="date"
              value={day}
              min={from}
              max={key(add(date(from), 6))}
              onChange={(e) => select(e.target.value)}
            />
          </label>
          <label>
            Proposed start
            <input
              required
              type="time"
              value={time(start)}
              onChange={(e) => e.target.value && set(minutes(e.target.value))}
            />
          </label>
        </div>
        {!valid && (
          <p role="alert">
            That time is unavailable. Pick an opening below or change your
            preferences.
          </p>
        )}
        <small>Available start times</small>
        <div className="weekSlots">
          {options.map((o) => (
            <button
              key={o.date + ":" + o.start}
              className={
                o.date === day && start >= o.start && start <= o.last
                  ? "active"
                  : ""
              }
              type="button"
              onClick={() => {
                select(o.date);
                set(o.start);
              }}
            >
              {showDay(o.date)}
              <span>
                {clock(o.start)}
                {o.start !== o.last ? " – " + clock(o.last) : ""}
              </span>
            </button>
          ))}
        </div>
        <button className="primary" disabled={!valid}>
          Move block
        </button>
      </form>
    </Modal>
  );
}
function Capacity({ windows, blocks }) {
  const capacity = sum(windows, (d) => d.capacity);
  const planned = sum(blocks, (b) => b.end - b.start);
  return (
    <div className="capacity">
      <div>
        <div className="eyebrow">Seven-day capacity</div>
        <h2>
          {durationText(capacity)} <span>available</span>
        </h2>
        <div className="capacityKey">
          <span>Booked & breaks</span>
          <span>Available</span>
          {!!planned && <span>Proposed · {durationText(planned)}</span>}
        </div>
      </div>
      <div className="dayLoads">
        {windows.map((d) => {
          const booked = sum(
            blocks.filter((b) => b.date === d.day),
            (b) => b.end - b.start,
          );
          const load = d.span
              ? (100 * Math.max(0, d.span - d.capacity - booked)) / d.span
              : 0,
            fill = d.span ? (100 * booked) / d.span : 0;
          const label =
            showDay(d.day) +
            " · " +
            durationText(d.capacity) +
            " free after plan";
          return (
            <div
              className={d.span ? "" : "off"}
              title={label}
              aria-label={label}
              key={d.day}
            >
              <small>{d.off ? "Off" : durationText(d.capacity)}</small>
              <div>
                <i style={{ height: load + "%" }} />
                <i style={{ height: fill + "%" }} />
              </div>
              <b>{fmt(date(d.day), { weekday: "short" })}</b>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function WeekPlanner({ data, go, today, now, openTask, book }) {
  const [from, choose] = useState(today),
    [w, set] = useState(data.weekRules || defaultWeek);
  const [draft, review] = useState(null),
    [except, skip] = useState([]),
    [modal, dialog] = useState(null),
    [err, warn] = useState("");
  const tasks = candidates(data),
    selected = tasks.filter((t) => !except.includes(t.id));

  const close = () => dialog(null);
  const blocks = draft || [];
  const windows = weekWindows([...data.events, ...blocks], from, w, now);
  const ordered = blocks
    .slice()
    .sort((a, b) => a.date.localeCompare(b.date) || a.start - b.start);
  const backlog = selected.filter(
    (t) => !blocks.some((b) => b.taskId === t.id),
  );
  const late = blocks.filter((b) => {
    const t = tasks.find((t) => t.id === b.taskId);
    return t?.due && b.date > t.due;
  });
  const canPlan = from >= today && windows.length > 0 && selected.length > 0;
  function generate() {
    warn("");
    review(propose(data.events, selected, from, w, new Date()).blocks);
  }
  function accept() {
    if (!verifyPlan(data, blocks, from, w, new Date()))
      return warn(
        "A time or task changed. Rebuild the preview before booking.",
      );
    book(blocks, w);
  }
  return (
    <div className="content planningPage">
      <header className="wrap">
        <div>
          <h1>Week planner</h1>
          <p>Fit open tasks around your calendar.</p>
        </div>
        <div className="line wrap">
          {draft ? (
            <button
              className="outline"
              onClick={() => {
                review(null);
                warn("");
              }}
            >
              <ArrowLeft />
              Change selection
            </button>
          ) : (
            <button className="outline" onClick={() => dialog("rules")}>
              <SlidersHorizontal />
              Preferences
            </button>
          )}
          {!draft ? (
            <button className="primary" disabled={!canPlan} onClick={generate}>
              Preview plan <ArrowRight />
            </button>
          ) : (
            <button
              className="primary"
              disabled={!blocks.length}
              onClick={accept}
            >
              <CalendarPlus />
              Book {blocks.length} {blocks.length === 1 ? "block" : "blocks"}
            </button>
          )}
        </div>
      </header>
      <div className="planStrip line wrap">
        <label className="checkLine">
          <CalendarRange />
          From
          <input
            aria-label="Plan from"
            type="date"
            min={today}
            disabled={!!draft}
            value={from}
            onChange={(e) => choose(e.target.value)}
          />
        </label>
        <span className="spacer" />
        <span>
          <Clock3 />
          {clock(w.start)} – {clock(w.end)}
        </span>
        <span>{w.buffer} min breaks</span>
        <span>{w.weekends ? "All days" : "Weekdays"}</span>
        <span>{w.balance ? "Balanced" : "Earliest first"}</span>
      </div>
      {(!windows.length || from < today) && (
        <p role="alert">Choose today or a future date.</p>
      )}
      {windows.length > 0 && <Capacity windows={windows} blocks={blocks} />}
      {err && <p role="alert">{err}</p>}
      {!draft ? (
        <div className="weekBox">
          <header className="wrap">
            <div>
              <h2>Tasks to schedule</h2>
              <p>
                {selected.length} selected ·{" "}
                {durationText(sum(selected, (t) => t.estimate))} estimated
              </p>
            </div>
            <div className="line">
              <button
                onClick={() =>
                  skip(
                    selected.length === tasks.length
                      ? tasks.map((t) => t.id)
                      : [],
                  )
                }
                disabled={!tasks.length}
              >
                {selected.length === tasks.length
                  ? "Clear selection"
                  : "Select all"}
              </button>
              <button
                className="outline"
                onClick={() => openTask(freshTask(from))}
              >
                <Plus />
                New task
              </button>
            </div>
          </header>
          {tasks.map((t) => (
            <label key={t.id} className="weekTask">
              <input
                type="checkbox"
                checked={!except.includes(t.id)}
                onChange={(e) =>
                  skip(
                    e.target.checked
                      ? except.filter((id) => id !== t.id)
                      : [...except, t.id],
                  )
                }
              />
              <div className="weekName">
                <b>{t.title}</b>
                <small>
                  <i style={{ background: projectColor(t.project) }} />
                  {t.project || "Inbox"} · {t.priority} priority
                </small>
              </div>
              <small>{dueLabel(t.due, today)}</small>
              <span>{durationText(t.estimate)}</span>
            </label>
          ))}
          {!tasks.length && (
            <div className="weekBlank">
              <Sunrise />
              <h3>No unscheduled tasks</h3>
              <p>Create a task or review your calendar.</p>
              <button className="active" onClick={() => go("Calendar")}>
                Open calendar
              </button>
            </div>
          )}
          <p className="planFoot">
            Tasks with an existing calendar block stay in place. Earlier
            deadlines come first, then higher priorities. Each task needs one
            continuous opening.
          </p>
        </div>
      ) : (
        <div className="weekBox">
          <header className="wrap">
            <div>
              <h2>Review your plan</h2>
              <p>
                {durationText(sum(blocks, (b) => b.end - b.start))} proposed ·
                Nothing saved yet
              </p>
            </div>
            <button className="outline" onClick={generate}>
              <RotateCcw />
              Rebuild preview
            </button>
          </header>
          {late.length > 0 && (
            <div className="weekWarning">
              <AlertTriangle />
              {late.length} after the due date. Booking leaves deadlines
              unchanged.
            </div>
          )}
          {ordered.map((b, i) => (
            <React.Fragment key={b.id}>
              {ordered[i - 1]?.date !== b.date && (
                <div className="weekDate eyebrow">{showDay(b.date)}</div>
              )}
              <div className="weekTask">
                <div className="slotTime">
                  {clock(b.start)}
                  <small>{clock(b.end)}</small>
                </div>
                <div className="weekName">
                  <b>{b.title}</b>
                  <small>
                    {durationText(b.end - b.start)}
                    {late.includes(b) && " · After deadline"}
                  </small>
                </div>
                <button
                  className="outline"
                  aria-label={"Move " + b.title}
                  onClick={() => dialog(b)}
                >
                  Move
                  <ChevronRight />
                </button>
                <Icon
                  icon={X}
                  label={"Exclude " + b.title}
                  onClick={() => review(blocks.filter((v) => v !== b))}
                />
              </div>
            </React.Fragment>
          ))}
          {!!backlog.length && (
            <div className="unplaced">
              <h3>Left unscheduled · {backlog.length}</h3>
              <p>
                Excluded or no matching opening. Change selection or working
                hours to try again.
              </p>
              {backlog.map((t) => (
                <div key={t.id}>
                  {t.title} · {durationText(t.estimate)}
                </div>
              ))}
            </div>
          )}
          <p className="planFoot">
            These blocks appear on your Work calendar with 15-minute reminders.
            Move them later in Calendar or undo the whole booking immediately.
          </p>
        </div>
      )}
      {modal === "rules" && <Rules {...{ w, set, close }} />}
      {modal?.taskId && tasks.some((t) => t.id === modal.taskId) && (
        <Adjust
          {...{ data, blocks, w, from, now, close }}
          task={tasks.find((t) => t.id === modal.taskId)}
          block={modal}
          move={(block) => {
            review(blocks.map((b) => (b === modal ? block : b)));
            close();
          }}
        />
      )}
    </div>
  );
}
