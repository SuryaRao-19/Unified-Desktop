import React, { useState } from "react";
import {
  Wallet,
  CircleCheck,
  CalendarPlus,
  GripVertical,
  X,
  Trash2,
  Copy,
  BookmarkPlus,
  ArrowRight,
  CalendarRange,
  Plus,
  Globe2,
  CalendarCheck,
  ChevronRight,
} from "lucide-react";
import { date, key, fmt, add, types } from "./model";
import { Modal, Icon } from "./ui";
import { projectColor, freshTask } from "./work";
import { candidates, defaultWeek, alternatives } from "./week.js";
import { periodText, durationText } from "./planning";
import {
  reflow,
  missedTasks,
  draftCopy,
  eventTemplate,
  zoneChoices,
  zoneLabel,
} from "./calendarTools.js";

export function YearView({ allDates, index, now, open }) {
  const label = React.useRef(null);
  const pick = (text) => {
    label.current.textContent = text;
  };
  return (
    <section className="yearView">
      <div className="yearLegend">
        <small>Events per day</small>
        {["0", "1", "2", "3", "4+"].map((n, i) => (
          <span key={n} data-count={i}>
            {n}
          </span>
        ))}
        <div className="spacer" />
        <small ref={label}>Choose a date for its day plan</small>
      </div>
      {Array.from({ length: 12 }, (_, i) => {
        const month = allDates.filter((d) => d.getMonth() === i);
        const items = month.map((d) => index.get(key(d)));
        return (
          <article key={i}>
            <header>
              <h3>{fmt(month[0], { month: "long" })}</h3>
              <small>
                {items.reduce((sum, list) => sum + list.length, 0)} events
              </small>
            </header>
            <div>
              {Array.from("MTWTFSS", (s, i) => (
                <small key={i}>{s}</small>
              ))}
              {month.map((d, j) => {
                const count = items[j].length;
                const desc =
                  fmt(d, { weekday: "short", month: "short", day: "numeric" }) +
                  " · " +
                  count +
                  (count === 1 ? " event" : " events");
                return (
                  <button
                    key={key(d)}
                    style={
                      j === 0
                        ? { gridColumnStart: 1 + ((d.getDay() + 6) % 7) }
                        : {}
                    }
                    aria-label={desc}
                    aria-current={key(d) === key(now) ? "date" : undefined}
                    title={items[j].map((e) => e.title).join("\n") || desc}
                    onFocus={() => pick(desc)}
                    onMouseEnter={() => pick(desc)}
                    data-count={Math.min(count, 4)}
                    onClick={() => open(d)}
                  >
                    {d.getDate()}
                  </button>
                );
              })}
            </div>
          </article>
        );
      })}
    </section>
  );
}

export function TaskShelf({ work, day, close, review }) {
  const [query, setQuery] = useState("");
  const missed = missedTasks(work.data, work.now);
  const tasks = candidates(work.data).filter((t) =>
    (t.title + " " + t.project).toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <section className="taskShelf">
      <header>
        <h3>Unscheduled</h3>
        <Icon icon={X} label="Close task tray" onClick={close} />
      </header>
      <small>
        Drag onto the calendar or select a task to review a suggested time.
      </small>
      {missed.length > 0 && (
        <button className="active" onClick={review}>
          Reschedule missed · {missed.length}
        </button>
      )}
      <input
        type="search"
        aria-label="Filter unscheduled tasks"
        placeholder="Task or project"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      {tasks.map((t) => (
        <button
          className="shelfTask"
          key={t.id}
          draggable
          onDragStart={(e) => {
            e.dataTransfer.setData("application/x-unified-task", t.id);
            e.dataTransfer.effectAllowed = "copy";
          }}
          onClick={() => {
            const start = key(day) < work.today ? work.now : day;
            const options = alternatives(
              work.data,
              t,
              [],
              key(start),
              work.data.weekRules || defaultWeek,
              work.now,
            );
            if (!options.length) {
              work.notice(
                "No available time in the next seven days. Drag onto the grid to choose a time.",
              );
              return;
            }
            work.place(t, date(options[0].date), options[0].start);
          }}
        >
          <GripVertical />
          <div>
            <b>{t.title}</b>
            <small style={{ "--project": projectColor(t.project) }}>
              {t.project || "Inbox"} · {durationText(t.estimate)}
            </small>
            {t.due && (
              <small>
                Due {fmt(date(t.due), { month: "short", day: "numeric" })}
              </small>
            )}
          </div>
          <CalendarPlus />
        </button>
      ))}
      {!tasks.length && <p>{query ? "No matching tasks" : "All caught up"}</p>}
      <button
        className="outline"
        onClick={() => work.openTask(freshTask(key(day)))}
      >
        <Plus />
        Create task
      </button>
      <button className="active" onClick={() => work.go("Week planner")}>
        Plan the week
        <ArrowRight />
      </button>
    </section>
  );
}

export function ViewOptions({ work, day, close }) {
  const prefs = work.data.prefs;
  const [taskDates, tasks] = useState(!!prefs.taskDates),
    [billDates, bills] = useState(!!prefs.billDates);
  const [zone, setZone] = useState(prefs.zone || "");
  const [scale, setScale] = useState(prefs.scale || 72);
  const [shade, setShade] = useState(prefs.shade !== false);
  const [loads, setLoads] = useState(prefs.loads !== false);
  return (
    <Modal title="Calendar display" close={close}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (work.pref({ zone, scale, shade, loads, taskDates, billDates }))
            close();
        }}
      >
        <label>
          Hour height
          <select value={scale} onChange={(e) => setScale(+e.target.value)}>
            {[48, 60, 72, 90, 120].map((n) => (
              <option key={n} value={n}>
                {n} px{n === 72 ? " · Default" : ""}
              </option>
            ))}
          </select>
        </label>
        <label>
          Second time zone
          <select value={zone} onChange={(e) => setZone(e.target.value)}>
            <option value="">Local only</option>
            {zoneChoices.map((z) => (
              <option value={z} key={z}>
                {z.replaceAll("_", " ")}
              </option>
            ))}
          </select>
        </label>
        {zone && (
          <small className="line">
            <Globe2 />
            09:00 local = {zoneLabel(day, 540, zone)} on the selected date
          </small>
        )}
        <label className="checkLine">
          <input
            type="checkbox"
            checked={shade}
            onChange={(e) => setShade(e.target.checked)}
          />
          Shade outside planner hours
        </label>
        <label className="checkLine">
          <input
            type="checkbox"
            checked={loads}
            onChange={(e) => setLoads(e.target.checked)}
          />
          Show daily workload bars
        </label>
        <div className="layerSettings">
          <h3>Calendar overlays</h3>
          <small>
            Show due dates in the time grid and month view. These stay outside
            exports and leave time available.
          </small>
          <label className="checkLine">
            <input
              type="checkbox"
              checked={taskDates}
              onChange={(e) => tasks(e.target.checked)}
            />
            Open task deadlines
          </label>
          <label className="checkLine">
            <input
              type="checkbox"
              checked={billDates}
              onChange={(e) => bills(e.target.checked)}
            />
            Upcoming bills
          </label>
        </div>
        <footer>
          <button type="button" onClick={close}>
            Cancel
          </button>
          <button className="primary">Apply display</button>
        </footer>
      </form>
    </Modal>
  );
}
const bundled = [
  ["Focus session", "Work", 540, 630],
  ["Team check-in", "Work", 600, 615],
  ["Study session", "Class", 960, 1020],
  ["Evening walk", "Personal", 1080, 1110],
].map(([title, type, start, end]) => ({ title, type, start, end, alert: 15 }));
export function Templates({ work, day, close }) {
  const list = work.data.templates || [];
  return (
    <Modal title="Event templates" close={close}>
      <p>
        Choose a starting point for{" "}
        {fmt(day, { month: "long", day: "numeric" })}. Right-click a timed event
        to save your own template.
      </p>
      <div className="templateList">
        {[...list, ...bundled].map((e) => (
          <div className="line" key={e.id || e.title}>
            <button
              className={"tone t" + types.indexOf(e.type)}
              onClick={() => {
                close();
                work.edit(draftCopy(e, key(day)));
              }}
            >
              <i />
              <span>
                {e.title}
                <small>
                  {e.type} · {periodText(e)}
                </small>
              </span>
              <ChevronRight />
            </button>
            {e.id && (
              <Icon
                icon={Trash2}
                label={"Remove template " + e.title}
                onClick={() =>
                  work.update({ templates: list.filter((t) => t.id !== e.id) })
                }
              />
            )}
          </div>
        ))}
      </div>
    </Modal>
  );
}

export function EventActions({ entry, work, close }) {
  const open = (d) => {
    close();
    work.edit(d);
  };
  return (
    <Modal title="Event actions" close={close}>
      <h3>{entry.title}</h3>
      <p>
        {fmt(date(entry.on), { month: "long", day: "numeric" })} ·{" "}
        {periodText(entry)}
      </p>
      <div className="contextActions">
        <button onClick={() => open(entry)}>
          <CalendarCheck />
          Edit event
        </button>
        <button onClick={() => open(draftCopy(entry, entry.on))}>
          <Copy />
          Duplicate event
        </button>
        <button
          onClick={() => open(draftCopy(entry, key(add(date(entry.on), 7))))}
        >
          <CalendarRange />
          Copy to next week
        </button>
        <button
          onClick={() => {
            if (
              work.update({
                templates: [
                  eventTemplate(entry),
                  ...(work.data.templates || []),
                ],
              })
            ) {
              close();
              work.notice("Saved to event templates");
            }
          }}
        >
          <BookmarkPlus />
          Save as template
        </button>
      </div>
    </Modal>
  );
}

export function CatchUp({ work, close }) {
  const { data, now } = work;
  const tasks = missedTasks(data, now);
  const [ids, setIds] = useState(() => tasks.map((t) => t.id));
  const { moved, events } = reflow(data, now, ids);
  const [stale, refresh] = useState(false);
  return (
    <Modal title="Reschedule unfinished tasks" close={close}>
      <p>
        Review new times over the next seven days using your week planner
        settings. Original deadlines stay in place.
      </p>
      <div className="catchUp">
        {tasks.map((t) => {
          const old = data.events.find((e) => e.taskId === t.id);
          const block = moved.find((e) => e.taskId === t.id);
          return (
            <label key={t.id}>
              <input
                type="checkbox"
                checked={ids.includes(t.id)}
                onChange={(e) =>
                  setIds(
                    e.target.checked
                      ? [...ids, t.id]
                      : ids.filter((k) => k !== t.id),
                  )
                }
              />
              <span>
                <b>{t.title}</b>
                <small>
                  {old.date} · {periodText(old)}
                </small>
                {ids.includes(t.id) && (
                  <strong>
                    {block
                      ? block.date + " · " + periodText(block)
                      : "No opening found"}
                  </strong>
                )}
                {block && t.due && block.date > t.due && (
                  <small>After due date · {t.due}</small>
                )}
              </span>
            </label>
          );
        })}
      </div>
      {stale && (
        <p role="alert">
          The available times changed. Review the updated plan.
        </p>
      )}
      <footer>
        <button onClick={close}>Cancel</button>
        <button
          className="primary"
          disabled={!moved.length}
          onClick={() => {
            const next = reflow(data, new Date(), ids);
            if (JSON.stringify(next.moved) !== JSON.stringify(moved)) {
              refresh(true);
              return;
            }
            if (work.reschedule(events, moved[0])) close();
          }}
        >
          Reschedule {moved.length}
        </button>
      </footer>
    </Modal>
  );
}

export function DueChips({ list, work }) {
  return list?.map(({ kind, item }) => {
    const title = kind + " due · " + (item.title || item.label);
    return (
      <button
        className={"chip dueChip " + (kind === "Bill" ? "t4" : "t0")}
        key={kind + item.id}
        aria-label={title}
        title={title}
        onClick={(ev) => {
          ev.stopPropagation();
          if (kind === "Bill") work.go("Expenses", true);
          else work.openTask(item);
        }}
      >
        {kind === "Bill" ? <Wallet /> : <CircleCheck />}
        {item.title || item.label}
      </button>
    );
  });
}

export function JumpToDate({ day, now, move, close }) {
  const [stamp, change] = useState(key(day));
  return (
    <Modal title="Jump to date" close={close}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (stamp) move(date(stamp));
        }}
      >
        <label>
          Go to
          <input
            type="date"
            value={stamp}
            min="1000-01-01"
            max="9998-12-31"
            onChange={(e) => change(e.target.value)}
            required
          />
        </label>
        <div className="line wrap">
          {[
            [0, "Today"],
            [1, "Tomorrow"],
            [7, "In a week"],
            [30, "In 30 days"],
          ].map(([delta, label]) => (
            <button
              key={label}
              type="button"
              className="outline"
              onClick={() => change(key(add(now, delta)))}
            >
              {label}
            </button>
          ))}
        </div>
        <footer>
          <button type="button" onClick={close}>
            Cancel
          </button>
          <button className="primary">Show date</button>
        </footer>
      </form>
    </Modal>
  );
}
