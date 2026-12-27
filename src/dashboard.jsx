import React, { useState } from "react";
import {
  Sprout,
  GripVertical,
  CalendarClock,
  ArrowUp,
  ArrowDown,
  Search,
  SlidersHorizontal,
  Plus,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  Timer,
  Wallet,
  BookLock,
  Clapperboard,
  Play,
  ChevronRight,
  Clock3,
  ArrowRight,
} from "lucide-react";
import { Icon, Modal, Select, Arrows } from "./ui";
import { key, add, monday, days, fmt, types, clock, date } from "./model";
import {
  parseQuick,
  dailyPlan,
  durationText,
  periodText,
  available,
} from "./planning";
import { overview, monthBudget, monthKey } from "./ledger";
import { money } from "./money";
import {
  panels,
  landing,
  filterTasks,
  finished,
  freshTask,
  dueLabel,
} from "./work";
import { TaskRow, TimerBar } from "./tasks";
import { HabitStrip } from "./habits.jsx";
import { NotebookPen } from "lucide-react";
import { projectInfo, progress } from "./projects.js";
import { Scene } from "./harbor";
import { advance, position } from "./library";
import { budgetReview } from "./allocations";
import { TriangleAlert } from "lucide-react";
import { QuickEntry } from "./activity";
import { Poster } from "./poster";
function Ordered({ home, children, update }) {
  const order = home?.order || panels;
  const [drag, setDrag] = useState("");
  const ordered = React.Children.toArray(children)
    .sort((a, b) => order.indexOf(a.props.name) - order.indexOf(b.props.name))
    .map((child) => {
      const p = child.props.name;
      const width =
        home?.widths?.[p] || (panels.indexOf(p) < 2 ? "Half" : "Small");
      const drop = (e) => {
        if (!drag || drag === p) return;
        e.preventDefault();
        const next = order.filter((x) => x !== drag);
        next.splice(order.indexOf(p), 0, drag);
        setDrag("");
        update({
          home: {
            name: "",
            startup: "Calendar",
            hidden: [],
            ...home,
            order: next,
          },
        });
      };
      return React.cloneElement(child, {
        width,
        dragging: !!drag,
        drop,
        setDrag,
      });
    });
  return (
    <div className="boardGrid">
      <div className="homeGrid">
        {ordered.filter((c) => order.indexOf(c.props.name) < 2)}
      </div>
      <div className="miniGrid">
        {ordered.filter((c) => order.indexOf(c.props.name) >= 2)}
      </div>
    </div>
  );
}
export function Customize({ data, update, close }) {
  const [home, set] = useState(
    data.home || { name: "", startup: "Calendar", hidden: [] },
  );
  return (
    <Modal title="Customize dashboard" close={close}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (update({ home: { ...home, name: home.name.trim() } })) close();
        }}
      >
        <label>
          Display name
          <input
            placeholder="Optional"
            value={home.name}
            maxLength="32"
            onChange={(e) => set({ ...home, name: e.target.value })}
          />
        </label>
        <label>
          Open at startup
          <Select
            aria-label="Open at startup"
            options={landing}
            value={home.startup}
            onChange={(e) => set({ ...home, startup: e.target.value })}
          />
        </label>
        <div className="sceneSelector">
          <h3>Dashboard artwork</h3>
          <div className="scenePicks">
            {["Harbor", "Valley", "Lake", "Terraces", "Dunes", "Quiet"].map(
              (name) => (
                <button
                  key={name}
                  type="button"
                  aria-pressed={(home.scene || "Harbor") === name}
                  onClick={() => set({ ...home, scene: name })}
                >
                  <span>
                    <Scene name={name} />
                  </span>
                  {name}
                </button>
              ),
            )}
          </div>
        </div>
        <label className="checkLine">
          <input
            type="checkbox"
            checked={!!home.compact}
            onChange={(e) => set({ ...home, compact: e.target.checked })}
          />
          Compact layout
        </label>
        <label className="checkLine">
          <input
            type="checkbox"
            checked={!home.hideHabits}
            onChange={(e) => set({ ...home, hideHabits: !e.target.checked })}
          />
          Show today’s habits
        </label>
        <label className="checkLine">
          <input
            type="checkbox"
            checked={!home.hidePins}
            onChange={(e) => set({ ...home, hidePins: !e.target.checked })}
          />
          Show pinned projects
        </label>
        <h3>Cards and order</h3>
        <small>
          Drag cards by their handles on the dashboard, or move and resize them
          here.
        </small>
        <div className="orderList">
          {(home.order || panels).map((p, i) => {
            function move(n) {
              const order = [...(home.order || panels)];
              order.splice(i, 1);
              order.splice(i + n, 0, p);
              set({ ...home, order });
            }
            return (
              <div className="line" key={p}>
                <label className="checkLine">
                  <input
                    type="checkbox"
                    checked={!home.hidden.includes(p)}
                    onChange={(e) =>
                      set({
                        ...home,
                        hidden: e.target.checked
                          ? home.hidden.filter((h) => h !== p)
                          : [...home.hidden, p],
                      })
                    }
                  />
                  {p}
                </label>
                <div className="spacer" />
                <Select
                  aria-label={p + " width"}
                  options={
                    panels.indexOf(p) < 2
                      ? ["Half", "Full"]
                      : ["Small", "Half", "Full"]
                  }
                  value={
                    home.widths?.[p] ||
                    (panels.indexOf(p) < 2 ? "Half" : "Small")
                  }
                  onChange={(e) =>
                    set({
                      ...home,
                      widths: { ...home.widths, [p]: e.target.value },
                    })
                  }
                />
                <Icon
                  icon={ArrowUp}
                  label={"Move " + p + " up"}
                  disabled={i === 0}
                  onClick={() => move(-1)}
                />
                <Icon
                  icon={ArrowDown}
                  label={"Move " + p + " down"}
                  disabled={i === 5}
                  onClick={() => move(1)}
                />
              </div>
            );
          })}
        </div>
        <button className="primary">Save dashboard</button>
      </form>
    </Modal>
  );
}
export function Commands({
  data,
  close,
  go,
  edit,
  openTask,
  openTitle,
  today,
  now,
  pages,
  capture,
  customize,
  focus,
  toggleZen,
  findRecord,
  showDate,
}) {
  const [q, type] = useState(""),
    [index, pick] = useState(0),
    [scope, filter] = useState("All");
  const query = q.trim().toLowerCase();
  const hits = [];
  function addResult(group, title, kind, run, extra = "") {
    if (scope !== "All" && scope !== group) return;
    if (!(title + " " + kind + " " + extra).toLowerCase().includes(query))
      return;
    hits.push({ group, title, kind, run });
  }
  addResult("Actions", "New task", "Create", () => openTask(freshTask(today)));
  addResult("Actions", "Quick add event", "Create", () => capture("quick"));
  addResult("Actions", "New event", "Create", () => edit(eventDraft(today)));
  addResult("Actions", "New transaction", "Create", () =>
    capture("transaction"),
  );
  addResult("Actions", "Customize dashboard", "Appearance", customize);
  addResult("Actions", "Toggle focus view", "Ctrl Shift F", toggleZen);
  addResult("Actions", "Start focus session", "Timer", () => focus(""));
  addResult("Actions", "New workspace note", "Ctrl Shift N", () =>
    capture("note"),
  );
  for (const p of pages) addResult("Pages", p, "Go to", () => go(p));
  if (query)
    for (const p of projectInfo(data))
      addResult(
        "Pages",
        p.name,
        "Project",
        () => findRecord("Projects", { name: p.name }),
        p.goal,
      );
  if (query || scope === "Notes")
    for (const n of data.notes || [])
      if (!n.trashed)
        addResult(
          "Notes",
          n.title,
          n.folder,
          () => findRecord("Notes desk", n),
          n.body + " " + n.tags,
        );
  for (const t of data.tasks || [])
    addResult(
      "Tasks",
      t.title,
      t.project || "Task",
      () => openTask(t),
      t.notes + " " + t.steps.map((v) => v.title).join(" "),
    );
  for (const e of data.events)
    addResult(
      "Calendar",
      e.title,
      e.date,
      () => edit({ ...e, on: e.date }),
      [e.type, e.location, e.notes].join(" "),
    );
  for (const h of data.habits || [])
    addResult("Habits", h.name, "Habit", () => findRecord("Habits", h));
  for (const t of data.titles)
    addResult(
      "WatchVault",
      t.name,
      t.collection,
      () => openTitle(t),
      [t.genre, t.notes].join(" "),
    );
  for (const r of data.rows)
    addResult(
      "Expenses",
      r.label || r.category || "Transaction",
      r.date,
      () => findRecord("Expenses", r),
      r.category + " " + r.payment,
    );
  for (const r of data.bills || [])
    addResult(
      "Expenses",
      r.label,
      "Bill",
      () => findRecord("Expenses", r),
      r.category,
    );
  const items = hits.slice(0, 60);
  if (scope === "All" && q.trim()) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(query) && key(date(query)) === query)
      items.unshift({
        title: "Open " + query,
        group: "Calendar",
        kind: "Go to date",
        run: () => showDate(date(query)),
      });
    const event = parseQuick(q, now, now);
    if (event)
      items.unshift({
        group: "Calendar",
        title: event.title,
        kind: "Schedule · " + event.date + " · " + periodText(event),
        run: () =>
          edit({
            ...eventDraft(today),
            ...event,
            alert: event.alert ?? (event.allDay ? -1 : 15),
          }),
      });
    const title = q.trim().replace(/^task\s+/i, "");
    if (title.length <= 150)
      items.push({
        group: "Tasks",
        title: "Create task “" + title + "”",
        kind: "New",
        run: () => openTask({ ...freshTask(today), title }),
      });
  }
  function choose(i) {
    if (items[i]) {
      close();
      items[i].run();
    }
  }
  return (
    <Modal title="Quick search" close={close}>
      <div className="searchShell">
        <label>
          <Search />
          <input
            aria-label="Quick search"
            placeholder="Search or type an event, e.g. Lunch tomorrow at noon"
            value={q}
            maxLength={150}
            onChange={(e) => {
              type(e.target.value);
              pick(0);
              document.querySelector(".commandBox").scrollTop = 0;
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                choose(index);
              }
              if (["ArrowDown", "ArrowUp"].includes(e.key) && items.length) {
                e.preventDefault();
                const next =
                  (index + items.length + (e.key === "ArrowDown" ? 1 : -1)) %
                  items.length;
                pick(next);
                document
                  .getElementById("result-" + next)
                  ?.scrollIntoView({ block: "nearest" });
              }
            }}
          />
        </label>
        <div className="commandTabs">
          {[
            "All",
            "Actions",
            "Pages",
            "Tasks",
            "Calendar",
            "Habits",
            "Expenses",
            "WatchVault",
            "Notes",
          ].map((s) => (
            <button
              key={s}
              aria-pressed={scope === s}
              onClick={() => {
                filter(s);
                pick(0);
                document.querySelector(".commandBox").scrollTop = 0;
              }}
            >
              {s}
            </button>
          ))}
        </div>
        <div className="commandBox">
          {items.map(({ title, group, kind }, i) => {
            const Symbol = {
              Notes: NotebookPen,
              Tasks: CheckCircle2,
              Calendar: CalendarDays,
              Expenses: Wallet,
              Habits: Sprout,
              WatchVault: Clapperboard,
              Actions: Plus,
              Pages: ArrowUpRight,
            }[group];
            return (
              <button
                id={"result-" + i}
                className={index === i ? "active" : ""}
                key={i}
                onClick={() => choose(i)}
              >
                <Symbol />
                <span>{title}</span>
                <small>{kind}</small>
              </button>
            );
          })}
          {!items.length && <p>No results in {scope}</p>}
          {hits.length > 60 && (
            <small>
              Showing the first 60 matches. Refine your search to see more.
            </small>
          )}
        </div>
        <small className="line">
          <BookLock />
          Private entries are excluded.
          <span className="spacer" />
          <kbd>↑ ↓</kbd> Select <kbd>Enter</kbd> Open
        </small>
      </div>
    </Modal>
  );
}
const eventDraft = (day) => ({
  title: "",
  date: day,
  start: 540,
  end: 600,
  type: "Personal",
  repeat: "Never",
  alert: 15,
  notes: "",
});
function Panel({
  width,
  setDrag,
  drop,
  dragging,
  name,
  icon: I,
  go,
  children,
  action,
}) {
  return (
    <section
      data-width={width}
      onDragOver={(e) => {
        if (dragging) e.preventDefault();
      }}
      onDrop={drop}
      className={"homeCard home" + name + (dragging ? " movable" : "")}
    >
      <header>
        <h3>
          <span
            className="cardGrip"
            title={"Drag " + name}
            draggable
            onDragStart={(e) => {
              e.dataTransfer.effectAllowed = "move";
              e.dataTransfer.setData("text/plain", name);
              setDrag(name);
            }}
            onDragEnd={() => setDrag("")}
          >
            <GripVertical />
          </span>
          <span className="panelMark">
            <I />
          </span>
          {name}
        </h3>
        <div className="spacer" />
        {action}
        {go && <Icon icon={ArrowUpRight} label={"Open " + name} onClick={go} />}
      </header>
      {children}
    </section>
  );
}
export function Dashboard(props) {
  const {
    data,
    now,
    today,
    update,
    go,
    focus,
    edit,
    openTask,
    openTitle,
    customize,
    commands,
    calendar,
  } = props;
  const pinned = (data.projects || []).filter((p) => p.pinned && !p.archived);
  const [entry, showEntry] = useState(false);
  const [offset, shift] = useState(0);
  const selected = add(now, offset),
    stamp = key(selected),
    week = days(monday(selected), 7);
  const { labels, timed, minutes } = dailyPlan(data.events, selected);
  const current = now.getHours() * 60 + now.getMinutes();
  const events = [...labels, ...timed];
  const opening =
    offset < 0
      ? null
      : available(
          data.events,
          selected,
          30,
          offset ? 540 : Math.max(540, Math.ceil((current + 1) / 15) * 15),
        )[0];
  const tasks = filterTasks(data.tasks || [], {
    today,
    view: offset ? "All" : "Today",
  }).filter((t) => !offset || t.due === stamp);
  const done = tasks.filter(finished).length;
  const name = data.home?.name,
    show = (p) => !data.home?.hidden.includes(p);
  const m = monthKey(now),
    limit = data.budgets?.[m];
  let amount;
  try {
    amount = overview(data.rows.filter((r) => r.date.startsWith(m))).spent;
  } catch {
    amount = null;
  }
  const capCount = budgetReview(data.rows, m, data.allocations?.[m]).alerts
    .length;
  const budget = amount !== null && monthBudget(amount, limit);
  const next =
    data.titles.find(
      (t) =>
        t.collection === "Watched" &&
        ["Watching", "Rewatching"].includes(t.status) &&
        t.seen < t.episodes,
    ) || data.titles.find((t) => t.collection === "Watchlist");
  const samples =
    data.tasks?.some((t) => t.sample) || data.events.some((e) => e.sample);
  return (
    <div
      className={"content homePage" + (data.home?.compact ? " condensed" : "")}
    >
      <header className="wrap">
        <div className="line">
          <h1>Dashboard</h1>
          {samples && <small className="sampleBadge">Sample data</small>}
        </div>
        <div className="line">
          <button
            className="outline reviewShortcut"
            onClick={() => go("Weekly review")}
          >
            <ArrowUpRight />
            Review week
          </button>
          <button className="outline searchButton" onClick={commands}>
            <Search />
            Search <kbd>Ctrl K</kbd>
          </button>
          <button className="outline" onClick={customize}>
            <SlidersHorizontal />
            Customize
          </button>
        </div>
      </header>
      <div className="greeting">
        <Scene name={data.home?.scene} hour={now.getHours()} />
        <div>
          <div className="eyebrow">
            {fmt(now, {
              weekday: "long",
              month: "long",
              day: "numeric",
              year: "numeric",
            })}
          </div>
          <h2>
            Good{" "}
            {now.getHours() < 12
              ? "morning"
              : now.getHours() < 18
                ? "afternoon"
                : "evening"}
            {name ? ", " + name : ""}.
          </h2>
          <div className="line wrap">
            <button
              className="primary"
              onClick={() => openTask(freshTask(today))}
            >
              <Plus />
              New task
            </button>
            <button className="outline" onClick={() => edit(eventDraft(today))}>
              <CalendarDays />
              New event
            </button>
            <button
              className="outline planAction"
              onClick={() => go("Week planner")}
            >
              <CalendarClock />
              Plan week
            </button>
            <button
              className="outline"
              title="Ctrl + Shift + N"
              onClick={() => props.capture("note")}
            >
              <NotebookPen />
              New note
            </button>
          </div>
        </div>
      </div>
      {data.notes?.some((n) => n.pinned && !n.trashed) && (
        <div className="projectPins notePins">
          <small>Notes</small>
          {data.notes
            .filter((n) => n.pinned && !n.trashed)
            .map((n) => (
              <button
                key={n.id}
                onClick={() => props.findRecord("Notes desk", n)}
              >
                <NotebookPen />
                <b>{n.title}</b>
              </button>
            ))}
        </div>
      )}
      {pinned.length > 0 && !data.home?.hidePins && (
        <div className="projectPins" aria-label="Pinned projects">
          <small>Pinned</small>
          {pinned.map((p) => {
            const stats = progress(data, p, today);
            return (
              <button
                key={p.name}
                onClick={() => props.findRecord("Projects", { name: p.name })}
                style={{
                  "--project": p.color,
                  "--amount": stats.percent * 3.6 + "deg",
                }}
              >
                <i />
                <b>{p.name}</b>
                <small>{stats.percent}%</small>
                {stats.late.length > 0 && (
                  <span>{stats.late.length} overdue</span>
                )}
              </button>
            );
          })}
        </div>
      )}
      {(show("Schedule") || show("Tasks")) && (
        <div className="dateRail">
          <div>
            <b>{offset ? dueLabel(stamp, today) : "Today"}</b>
            <button onClick={() => shift(0)} disabled={!offset}>
              {offset
                ? "Back to today"
                : fmt(selected, { month: "long", day: "numeric" })}
            </button>
          </div>
          <div className="railDays">
            {week.map((d) => (
              <button
                key={key(d)}
                className={
                  stamp === key(d) ? "chosen" : today === key(d) ? "active" : ""
                }
                aria-label={d.toDateString()}
                onClick={() =>
                  shift(offset + Math.round((d - selected) / 86400000))
                }
              >
                <span>{fmt(d, { weekday: "short" })}</span>
                {d.getDate()}
                <i className="railMarks" aria-hidden="true">
                  {Array.from(
                    {
                      length: Math.min(
                        3,
                        dailyPlan(data.events, d).timed.length +
                          dailyPlan(data.events, d).labels.length,
                      ),
                    },
                    (_, i) => (
                      <i key={i} />
                    ),
                  )}
                </i>
              </button>
            ))}
          </div>
          <Arrows move={(n) => shift(offset + n * 7)} />
        </div>
      )}
      <HabitStrip {...props} />
      <Ordered home={data.home} update={update}>
        {show("Schedule") && (
          <Panel
            name="Schedule"
            icon={CalendarDays}
            go={() => calendar(selected)}
            action={<small>{durationText(minutes)} booked</small>}
          >
            <div className="scheduleList">
              {events.map((e) => {
                const past = !offset && !e.allDay && e.end <= current,
                  live = !offset && !e.allDay && e.start <= current && !past;
                return (
                  <button
                    className={"agendaEntry " + (past ? "pastEvent" : "")}
                    key={e.id + e.on}
                    onClick={() => edit(e.original || e)}
                  >
                    <small>{e.allDay ? "All day" : clock(e.start)}</small>
                    <i
                      style={{
                        background: [
                          "#db8351",
                          "#7968d7",
                          "#348fca",
                          "#d45b81",
                          "#d6a537",
                          "#33ac95",
                        ][types.indexOf(e.type)],
                      }}
                    />
                    <div>
                      <b>{e.title}</b>
                      <small>
                        {e.type} · {periodText(e.original || e)}
                      </small>
                    </div>
                    {live && <em>Now</em>}
                    <ChevronRight />
                  </button>
                );
              })}
            </div>
            {!events.length && <p>No events scheduled.</p>}
            {opening && events.length < 4 && (
              <button
                className="freeWindow"
                onClick={() =>
                  edit({
                    ...eventDraft(stamp),
                    start: opening.start,
                    end: opening.start + 30,
                  })
                }
              >
                <Clock3 />
                <span>
                  {durationText(opening.end - opening.start)} free from{" "}
                  {clock(opening.start)}
                </span>
                <b>Book 30m</b>
              </button>
            )}
            <button
              className="cardAction"
              onClick={() => edit(eventDraft(stamp))}
            >
              <Plus />
              Add event
            </button>
          </Panel>
        )}
        {show("Tasks") && (
          <Panel
            name="Tasks"
            icon={CheckCircle2}
            go={() => go("Tasks")}
            action={
              <small>
                {done} of {tasks.length} done
              </small>
            }
          >
            <div className="meter">
              <i style={{ width: (100 * done) / (tasks.length || 1) + "%" }} />
            </div>
            <div className="scheduleList">
              {tasks.map((t) => (
                <TaskRow {...props} compact t={t} key={t.id} />
              ))}
            </div>
            {!tasks.length && <p>No tasks due.</p>}
            <button
              className="cardAction"
              onClick={() => openTask(freshTask(stamp))}
            >
              <Plus />
              Add task
            </button>
          </Panel>
        )}

        {show("Focus") && (
          <Panel
            name="Focus"
            go={() => go("Focus studio")}
            icon={Timer}
            action={
              <small>{durationText(data.focusLog?.[today] || 0)} today</small>
            }
          >
            {data.focus ? (
              <TimerBar {...props} />
            ) : (
              <div className="line wrap">
                <strong>25:00</strong>
                <div className="spacer" />
                <button className="active" onClick={() => focus("")}>
                  <Play />
                  Focus
                </button>
              </div>
            )}
            {data.studio && (
              <div className="focusGoal">
                <progress
                  aria-label="Daily focus progress"
                  value={Math.min(
                    data.focusLog?.[today] || 0,
                    data.studio.goal,
                  )}
                  max={data.studio.goal}
                />
                <small>{durationText(data.studio.goal)} daily target</small>
              </div>
            )}
          </Panel>
        )}
        {show("Expenses") && (
          <Panel
            name="Expenses"
            icon={Wallet}
            go={() => go("Expenses")}
            action={
              <Icon
                icon={Plus}
                label="Quick transaction"
                onClick={() => showEntry(true)}
              />
            }
          >
            {entry && (
              <QuickEntry
                {...{ data, update, today }}
                close={() => showEntry(false)}
              />
            )}
            {data.bills?.some((b) => !b.paused && b.due <= today) && (
              <button
                className="cardAction"
                onClick={() => go("Expenses", true)}
              >
                {data.bills.filter((b) => !b.paused && b.due <= today).length}{" "}
                due · Review bills
              </button>
            )}
            {capCount > 0 && (
              <button
                className="cardAction capAlert"
                onClick={() => go("Expenses", "limits")}
              >
                <TriangleAlert />
                {capCount} {capCount === 1 ? "limit" : "limits"} to review
              </button>
            )}
            <strong>{amount === null ? "Check ledger" : money(amount)}</strong>
            {budget && (
              <div className="meter">
                <i
                  style={{
                    width: budget.ratio + "%",
                    background: budget.remaining < 0 ? "#da5778" : "#279b8a",
                  }}
                />
              </div>
            )}
            <small>
              {budget
                ? budget.percent + "% of " + money(limit)
                : "Spent this month"}
            </small>
          </Panel>
        )}
        {show("WatchVault") && (
          <Panel
            name="WatchVault"
            icon={Clapperboard}
            go={() => go("WatchVault")}
          >
            {next ? (
              <div className="line nowPlaying">
                <Poster t={next} />
                <div>
                  <button onClick={() => openTitle(next)}>{next.name}</button>
                  <small>
                    {next.collection === "Watchlist"
                      ? "Watchlist"
                      : position(next)}
                  </small>
                </div>
                <Icon
                  icon={CheckCircle2}
                  label="Log next watch"
                  onClick={() => props.logMedia(advance(next))}
                />
              </div>
            ) : (
              <button className="cardAction" onClick={() => go("WatchVault")}>
                Explore library <ArrowRight />
              </button>
            )}
          </Panel>
        )}
        {show("Journal") && (
          <Panel name="Journal" icon={BookLock} go={() => go("Journal")}>
            <p>How was your day?</p>
            <button className="cardAction" onClick={() => go("Journal")}>
              Write privately <ArrowRight />
            </button>
          </Panel>
        )}
      </Ordered>
      {samples && (
        <div className="line demoLine">
          Sample data included
          <button
            onClick={() => {
              if (
                confirm(
                  "Remove untouched sample events, tasks and their timers?",
                )
              )
                update({
                  tasks: data.tasks?.filter((t) => !t.sample),
                  events: data.events.filter(
                    (e) =>
                      !e.sample &&
                      !data.tasks?.some((t) => t.sample && t.id === e.taskId),
                  ),
                  focus: data.tasks?.some(
                    (t) => t.sample && t.id === data.focus?.taskId,
                  )
                    ? null
                    : data.focus,
                });
            }}
          >
            Clear examples
          </button>
        </div>
      )}
    </div>
  );
}
