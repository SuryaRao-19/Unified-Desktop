import { Transfer } from "./transfer";
import React, { useEffect, useState, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  LayoutDashboard,
  FolderKanban,
  ChartSpline,
  ListChecks,
  Search,
  CalendarDays,
  Wallet,
  BookLock,
  Clapperboard,
  Settings2,
  PanelsTopLeft,
  PanelLeft,
  Clock3,
  Check,
  CalendarRange,
  ExternalLink,
  X,
  ChevronRight,
  Bookmark,
  ChartColumn,
  CheckCircle2,
  Undo2,
  Download,
  Upload,
} from "lucide-react";
import {
  add,
  key,
  days,
  schedule,
  date,
  time,
  clock,
  types,
  initial,
  prefs,
  validate,
  reminders,
} from "./model";
import { Calendar, Mini, Editor } from "./calendar";
import { recordViewing } from "./library";
import { Vault, TitleEditor } from "./vault";
import { Finance } from "./finance";
import { Journal } from "./journal";
import { Icon, Select } from "./ui";
import "./style.css";
import "./refine.css";
import { Dashboard, Customize, Commands } from "./dashboard";
import { Tasks, TaskEditor, FocusDialog, TimerBar } from "./tasks";
import { QuickEntry } from "./activity";
import { PlannerDialog } from "./eventEditor";
import {
  freshTask,
  blockFor,
  finishTimer,
  taskPatch,
  secondsLeft,
  timerLabel,
} from "./work";
import "./workspace.css";
import { WeekPlanner } from "./week.jsx";
import { CalendarClock } from "lucide-react";
import { Habits } from "./habits.jsx";
import { Sprout } from "lucide-react";
import "./polish.css";
import { Appearance } from "./appearance.jsx";
import { colors, darkPalette } from "./appearance.js";
import "./studio.css";

const desktop = window.unified;
const widget = location.hash === "#widget";
const storage = "unified-v2";
function read() {
  const raw = desktop ? desktop.read() : localStorage.getItem(storage);
  return raw === null ? initial() : validate(JSON.parse(raw));
}
const accents = {
  Violet: "#7154db",
  Teal: "#087e83",
  Blue: "#2964cc",
  Emerald: "#148053",
  Amber: "#aa590b",
  Pink: "#bf4086",
};
import { Projects } from "./projects.jsx";
import { Review } from "./review.jsx";
import "./atlas.css";
import { NotesDesk, CaptureNote } from "./desk.jsx";
import { FocusStudio } from "./focusStudio.jsx";
import { NotebookPen, Headphones } from "lucide-react";

const libraryPages = ["WatchVault", "Watched", "Watchlist", "Statistics"];
const sections = {
  Dashboard: LayoutDashboard,
  Tasks: ListChecks,
  Projects: FolderKanban,
  "Week planner": CalendarClock,
  Habits: Sprout,
  "Weekly review": ChartSpline,
  "Focus studio": Headphones,
  Calendar: CalendarDays,
  Timetable: CalendarRange,
  Expenses: Wallet,
  "Notes desk": NotebookPen,
  Journal: BookLock,
  WatchVault: Clapperboard,
  Watched: CheckCircle2,
  Watchlist: Bookmark,
  Statistics: ChartColumn,
};
function Widget({ data, now }) {
  const next = days(add(now, -1), 9)
    .flatMap((d) => schedule(data.events, d))
    .filter(
      (e) =>
        !e.taskId ||
        !data.tasks?.some((t) => t.id === e.taskId && t.status === "Done"),
    )
    .filter(
      (e) =>
        new Date(
          key(add(date(e.on), Math.floor(e.end / 1440))) +
            "T" +
            time(e.end % 1440),
        ) > now,
    )
    .slice(0, 4);
  return (
    <div className="widget">
      <header>
        <b>Planner</b>
        <button
          onClick={() => (desktop ? desktop.show() : window.opener?.focus())}
        >
          Open app <ExternalLink />
        </button>
        <Icon icon={X} label="Close" onClick={() => window.close()} />
      </header>
      <h1>{now.toLocaleTimeString()}</h1>
      {now.toDateString()}
      <p>Class alerts · {data.prefs.classes ? "On" : "Off"}</p>
      {data.focus && (
        <div className="widgetTimer">
          <b>{timerLabel(secondsLeft(data.focus, +now))}</b>
          {data.focus.cycle?.break
            ? data.focus.ends
              ? "Break"
              : "Break paused"
            : data.focus.ends
              ? "Focusing"
              : "Paused"}
        </div>
      )}
      <small>Coming up</small>
      {next.map((e) => (
        <article key={e.on + e.id} className={"tone t" + types.indexOf(e.type)}>
          {e.title} · {date(e.on).toLocaleDateString()}{" "}
          {e.allDay ? "All day" : clock(e.start)}
        </article>
      ))}
      {!next.length && <p>No events this week</p>}
    </div>
  );
}
function Settings({ data, update, pref, customize }) {
  const [shortcut, setShortcut] = useState(() => desktop?.shortcut());
  const [problem, setProblem] = useState("");

  const [transfer, setTransfer] = useState(null);
  function replace(next) {
    return update({
      home: undefined,
      tasks: [],
      focus: null,
      focusLog: {},
      viewings: [],
      bills: [],
      allocations: {},
      habits: [],
      weekRules: undefined,
      templates: [],
      projects: undefined,
      reviewTargets: undefined,
      notes: undefined,
      studio: undefined,
      focusRecords: undefined,
      wealth: undefined,
      ...next,
      budgets: next.budgets || {},
    });
  }
  function backup() {
    const a = document.createElement("a");
    a.download = "Unified-" + key(new Date()) + ".json";
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify(data)], { type: "application/json" }),
    );
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  async function restore(e) {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      if (parsed?.format === "unified-workspace-v1")
        return setTransfer({ archive: parsed });
      const next = validate(parsed);
      if (
        confirm(
          "Replace this profile with " +
            next.events.length +
            " events, " +
            next.titles.length +
            " titles, " +
            (next.tasks?.length || 0) +
            " tasks, " +
            (next.habits?.length || 0) +
            " habits, " +
            (next.bills?.length || 0) +
            " bills and " +
            next.rows.length +
            " expense rows? The journal is separate.",
        )
      )
        replace(next);
    } catch {
      alert("Unable to restore. Choose a valid Unified 2 backup.");
    }
  }
  return (
    <section className="content settings">
      <header>
        <h1>Settings</h1>
        <button className="outline" onClick={customize}>
          Customize dashboard
        </button>
      </header>
      <Appearance prefs={data.prefs} pref={pref} />
      <article>
        <h3>Theme</h3>
        <div className="line">
          {["Light", "Dark", "System"].map((t) => (
            <button
              key={t}
              className={data.prefs.theme === t ? "active" : "outline"}
              onClick={() => pref({ theme: t, palette: undefined })}
            >
              {t}
            </button>
          ))}
        </div>
        <h3>Accent color</h3>
        <div className="line wrap">
          {Object.entries(accents).map(([a, color]) => (
            <button
              key={a}
              className={
                (!data.prefs.palette || data.prefs.customAccent) &&
                data.prefs.accent === a
                  ? "active"
                  : ""
              }
              onClick={() => pref({ accent: a, customAccent: true })}
            >
              <i style={{ background: color }} />
              {a}
            </button>
          ))}
        </div>
      </article>
      <article>
        <label>
          Default collection
          <Select
            options={["Watched", "Watchlist"]}
            value={data.prefs.collection}
            onChange={(e) => pref({ collection: e.target.value })}
          />
        </label>
        <p>
          <button
            className="outline"
            onClick={() => update({ prefs: { ...prefs } })}
          >
            Reset preferences
          </button>
        </p>
      </article>
      <article>
        <h3>Reminders</h3>
        <p>
          {desktop
            ? "Keep Unified running in the tray to receive reminders."
            : "Keep this tab open for in-app reminders."}
        </p>
        <button
          className="outline"
          onClick={() => pref({ classes: !data.prefs.classes })}
        >
          Class alerts · {data.prefs.classes ? "On" : "Off"}
        </button>
      </article>
      <article>
        <h3>Quick search</h3>
        <p>
          Press Ctrl + K to find tasks, events, habits, transactions, bills and
          WatchVault titles. Enter a timed phrase to schedule it. Journal
          entries stay private.
        </p>
        <p>
          Ctrl + Shift + N captures a workspace note. Ctrl + Shift + E opens
          quick add. Ctrl + Shift + F toggles focus view. Escape restores
          navigation.
        </p>
        {desktop && (
          <label className="checkLine">
            <input
              type="checkbox"
              checked={!!shortcut}
              onChange={(e) => {
                const wanted = e.target.checked;
                const active = desktop.shortcut(wanted);
                setShortcut(active);
                setProblem(
                  active !== wanted
                    ? "Shortcut unavailable. Another app may already use it."
                    : "",
                );
              }}
            />
            Global quick search · Ctrl + Shift + Space
          </label>
        )}
        {problem && <small role="alert">{problem}</small>}
      </article>
      <article>
        <h3>Calendar shortcuts</h3>
        <div className="keys">
          {Object.entries({
            J: "Jump to date",
            C: "New event",
            Q: "Quick add",
            F: "Find time",
            T: "Today",
            D: "Day",
            Y: "Year",
            B: "Task tray",
            3: "Three days",
            "Alt + drag": "Duplicate event",
            "Right click": "Event actions",
            W: "Week",
            M: "Month",
            A: "Agenda",
            "/": "Find events",
            "← →": "Previous / next",
          }).map(([k, name]) => (
            <div key={k}>
              <kbd>{k}</kbd> {name}
            </div>
          ))}
        </div>
      </article>
      <article>
        <h3>Import &amp; export</h3>
        <div className="line wrap">
          <button className="primary" onClick={() => setTransfer({})}>
            <Download />
            Encrypted export
          </button>
          <button
            className="outline"
            onClick={() => document.getElementById("workspaceFile").click()}
          >
            <Upload />
            Import data
          </button>
        </div>
        <p>
          Download a password-protected workspace or import an encrypted or
          plain JSON backup. Use Journal for diary backups.
        </p>
        {transfer && (
          <Transfer
            {...transfer}
            data={data}
            replace={replace}
            close={() => setTransfer(null)}
          />
        )}
        <h3>Local data</h3>
        <p>
          {desktop ? "SQLite on this computer" : "This browser profile"} ·
          Backup includes workspace notes, your schedule, projects, tasks,
          weekly goals, focus history, expenses, habits, templates, library,
          posters and settings in plain JSON. The private journal is separate.
        </p>
        <div className="line">
          <button className="outline" onClick={backup}>
            <Download />
            Backup
          </button>
          <label className="outline">
            <Upload />
            Restore
            <input
              id="workspaceFile"
              hidden
              type="file"
              accept=".json"
              onChange={restore}
            />
          </label>
        </div>
      </article>
    </section>
  );
}
function SidebarClock() {
  const [now, set] = useState(new Date());
  useEffect(() => {
    const id = setInterval(() => set(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  return (
    <div className="live">
      <Clock3 />
      {now.toLocaleTimeString("en-US")}
    </div>
  );
}
function App() {
  const [data, setData] = useState(read),
    [now, tick] = useState(new Date()),
    [day, setDay] = useState(add(now, 0)),
    [page, nav] = useState(
      location.hash === "#calendar"
        ? "Calendar"
        : data.home?.startup || "Calendar",
    ),
    [task, openTask] = useState(null),
    [timer, focus] = useState(null),
    [modal, show] = useState(""),
    [title, openTitle] = useState(null),
    [view, mode] = useState("Week"),
    [hidden, hide] = useState([]),
    [item, edit] = useState(null),
    [reveal, jump] = useState(null),
    [collapsed, toggle] = useState(innerWidth < 850),
    [undo, remember] = useState(null),
    [notice, notify] = useState("");
  const [zen, setZen] = useState(false);
  const [target, setTarget] = useState(null);
  const calendar = ["Calendar", "Timetable"].includes(page);
  const [expensePanel, setExpensePanel] = useState(null);
  const go = (p, bills = false) => {
    setTarget(null);
    setExpensePanel(
      bills === true ? "bills" : bills === "limits" ? "limits" : null,
    );
    document.querySelector("main")?.scrollTo(0, 0);
    nav(p);
    if (innerWidth < 850) toggle(true);
  };
  function update(patch) {
    const next = { ...data, ...patch };
    try {
      const json = JSON.stringify(validate(next));
      if (desktop) {
        if (!desktop.write(json)) throw Error();
      } else localStorage.setItem(storage, json);
      setData(next);
      remember(null);
      return true;
    } catch {
      alert("Could not save changes. Check available storage and try again.");
      return false;
    }
  }
  const pref = (patch) => update({ prefs: { ...data.prefs, ...patch } });
  const save = (events) => {
    const newLink =
      item?.taskId && !item.id && events.some((e) => e.taskId === item.taskId);
    if (
      update({
        events,
        ...(newLink
          ? {
              tasks: data.tasks.map((t) =>
                t.id === item.taskId ? { ...t, sample: false } : t,
              ),
            }
          : {}),
      })
    ) {
      if (item) {
        const saved = events.find(
          (e) => !data.events.includes(e) && !e.skip?.includes(item.on),
        );
        if (saved) {
          jump(saved.allDay ? null : { start: saved.start });
          if (
            view === "Work week" &&
            [0, 6].includes(date(saved.date).getDay())
          )
            mode("Week");
          hide((list) => list.filter((t) => t !== saved.type));
          if (page === "Timetable" && saved.type !== "Class") nav("Calendar");
          if (!item.id || item.repeat === "Never" || saved.id !== item.id)
            setDay(date(saved.date));
        }
      }
      remember({
        events: data.events,
        ...(newLink ? { tasks: data.tasks } : {}),
      });
      edit(null);
      return true;
    }
  };
  useEffect(() => {
    const timer = setInterval(() => {
      const next = new Date();
      tick((old) =>
        widget || Math.floor(+next / 60000) !== Math.floor(+old / 60000)
          ? next
          : old,
      );
    }, 1000);
    const sync = (e) => {
      if (!e || e.key === storage) {
        setData(read());
        remember(null);
      }
    };
    if (desktop) desktop.listen(sync);
    window.addEventListener("storage", sync);
    return () => {
      clearInterval(timer);
      window.removeEventListener("storage", sync);
    };
  }, []);
  useEffect(() => {
    if (undo) {
      const t = setTimeout(() => remember(null), 7000);
      return () => clearTimeout(t);
    }
  }, [undo]);
  const minute = Math.floor(+now / 60000);
  const last = useRef(null);
  useEffect(() => {
    if (widget) return;
    for (const alert of reminders(data, now, last.current)) {
      if (sessionStorage.getItem(alert.id)) continue;
      sessionStorage.setItem(alert.id, "1");
      notify(alert.body);
      desktop?.notify(alert.body);
    }
    last.current = minute - 1;
  }, [minute, data]);
  const [systemDark, setSystemDark] = useState(
    () => matchMedia("(prefers-color-scheme: dark)").matches,
  );
  useEffect(() => {
    const query = matchMedia("(prefers-color-scheme: dark)");
    const changed = (e) => setSystemDark(e.matches);
    query.addEventListener("change", changed);
    return () => query.removeEventListener("change", changed);
  }, []);
  const today = key(now);
  const customize = () => show("customize");
  function logMedia(t) {
    if (!update(recordViewing(data, t, today))) return false;
    remember({ titles: data.titles, viewings: data.viewings || [] });
    return true;
  }
  function book(blocks, rules) {
    const ids = new Set(blocks.map((b) => b.taskId));
    if (
      !update({
        weekRules: rules,
        events: [...data.events, ...blocks],
        tasks: data.tasks.map((t) =>
          ids.has(t.id) ? { ...t, sample: false } : t,
        ),
      })
    )
      return;
    remember({
      events: data.events,
      tasks: data.tasks,
      weekRules: data.weekRules,
    });
    const first = blocks
      .slice()
      .sort((a, b) => a.date.localeCompare(b.date) || a.start - b.start)[0];
    setDay(date(first.date));
    mode("Week");
    hide((list) => list.filter((t) => t !== "Work"));
    jump({ start: first.start });
    go("Calendar");
  }
  function showDate(d) {
    setDay(d);
    if (
      ["Year", "Agenda", "Month"].includes(view) ||
      (view === "Work week" && [0, 6].includes(d.getDay()))
    )
      mode("Day");
    go("Calendar");
  }
  const work = {
    showDate,
    rollover: (patch) => {
      if (update(patch)) {
        remember({ tasks: data.tasks });
        return true;
      }
      return false;
    },
    notice: notify,
    reschedule: (events, first) => {
      if (!save(events)) return false;
      setDay(date(first.date));
      mode("Week");
      jump({ start: first.start });
      hide([]);
      return true;
    },
    findRecord: (page, record) => {
      go(page, !!record.cycle);
      setTarget({ ...record, token: crypto.randomUUID() });
    },
    capture: show,
    toggleZen: () => setZen((v) => !v),
    place: (task, d, start) =>
      edit({ ...blockFor(task, key(d), start), id: undefined }),
    book,
    logMedia,
    data,
    pref,
    update,
    today,
    now,
    go,
    edit,
    openTask,
    focus,
    openTitle,
    customize,
    commands: () => show("search"),
    change: (t) => update(taskPatch(data, t, today)),
    calendar: (d) => {
      setDay(d);
      mode("Day");
      hide([]);
      go("Calendar");
    },
  };
  useEffect(() => {
    if (widget || !data.focus?.ends) return;
    const timeout = setTimeout(
      () => {
        const patch = finishTimer(data, Date.now());
        if (patch && update(patch)) {
          const msg = data.focus.cycle?.break
            ? "Break complete · Start the next round when ready"
            : data.focus.minutes +
              " minutes of focus completed" +
              (patch.focus ? " · Break ready" : "");
          notify(msg);
          desktop?.notify(msg);
        }
      },
      Math.max(0, Math.min(2147483647, data.focus.ends - Date.now())),
    );
    return () => clearTimeout(timeout);
  }, [data, minute]);
  useEffect(() => {
    if (widget) return;
    const capture = () => {
      if (!document.querySelector("dialog[open]")) show("search");
    };
    const handle = (e) => {
      if (document.querySelector("dialog[open]")) return;
      if (e.key === "Escape") setZen(false);
      if ((!e.ctrlKey && !e.metaKey) || e.altKey) return;
      const k = e.key.toLowerCase();
      if (k === "k") {
        e.preventDefault();
        capture();
      }
      if (e.shiftKey && k === "n") {
        e.preventDefault();
        show("note");
      }
      if (e.shiftKey && k === "e") {
        e.preventDefault();
        show("quick");
      }
      if (e.shiftKey && k === "f") {
        e.preventDefault();
        setZen((v) => !v);
      }
    };
    window.addEventListener("keydown", handle);
    window.addEventListener("capture-command", capture);
    return () => {
      window.removeEventListener("keydown", handle);
      window.removeEventListener("capture-command", capture);
    };
  }, []);
  const demo = data.events.some((e) => e.sample);
  const dark = data.prefs.palette
    ? darkPalette(data.prefs.palette)
    : data.prefs.theme === "Dark" ||
      (data.prefs.theme === "System" && systemDark);
  return (
    <div
      className={
        "app " +
        (dark ? "dark " : "") +
        (collapsed ? "collapsed " : "") +
        (zen ? "zen" : "")
      }
      data-font={data.prefs.font}
      data-spacing={data.prefs.density}
      data-still={data.prefs.still}
      style={{
        "--accent": accents[data.prefs.accent] || accents.Violet,
        ...(data.prefs.palette ? colors(data.prefs.palette) : {}),
        ...(data.prefs.customAccent
          ? { "--accent": accents[data.prefs.accent] }
          : {}),
      }}
    >
      {widget ? (
        <Widget {...{ data, now }} />
      ) : (
        <>
          <aside>
            <header className="brand">
              <svg width="31" height="31" viewBox="0 0 32 32">
                <rect width="32" height="32" rx="10" fill="var(--accent)" />
                <path
                  d="M9 9v8a7 7 0 0 0 14 0V9"
                  stroke="white"
                  strokeWidth="3.7"
                  strokeLinecap="round"
                  fill="none"
                />
                <circle cx="16" cy="12" r="2.3" fill="white" />
              </svg>
              Unified
              <Icon
                icon={PanelLeft}
                label="Collapse sidebar"
                onClick={() => toggle(true)}
              />
            </header>
            <nav>
              {Object.entries(sections).map(([name, I]) =>
                libraryPages.slice(1).includes(name) &&
                !libraryPages.includes(page) ? null : (
                  <React.Fragment key={name}>
                    {name === "Dashboard" && (
                      <div className="navLabel">Workspace</div>
                    )}
                    {name === "Expenses" && (
                      <div className="navLabel">Personal</div>
                    )}
                    <button
                      aria-current={name === page ? "page" : undefined}
                      className={
                        (name === page ? "active " : "") +
                        (libraryPages.slice(1).includes(name) ? "indent" : "")
                      }
                      onClick={() => go(name)}
                    >
                      <I />
                      {name}
                      {name === "Tasks" && !!data.tasks?.length && (
                        <small aria-hidden="true" className="taskCount">
                          {data.tasks.filter((t) => t.status !== "Done").length}
                        </small>
                      )}
                      {name === "WatchVault" && (
                        <ChevronRight
                          className={
                            libraryPages.includes(page) ? "expandedVault" : ""
                          }
                        />
                      )}
                    </button>
                  </React.Fragment>
                ),
              )}
            </nav>
            {calendar && (
              <>
                <Mini {...{ day, setDay, now }} />
                {page !== "Timetable" && (
                  <div className="filters">
                    <small>My calendars</small>
                    {types.map((type, i) => (
                      <button
                        key={type}
                        aria-pressed={!hidden.includes(type)}
                        className={"tone t" + i}
                        onClick={() =>
                          hide(
                            hidden.includes(type)
                              ? hidden.filter((x) => x !== type)
                              : [...hidden, type],
                          )
                        }
                      >
                        <i>{!hidden.includes(type) && <Check size={12} />}</i>
                        {type}
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
            <div className="bottom">
              {data.focus && <TimerBar {...work} />}
              {!calendar && (
                <button onClick={work.commands}>
                  <Search />
                  Quick search <kbd>Ctrl K</kbd>
                </button>
              )}
              {demo && calendar && (
                <button
                  className="clear"
                  onClick={() => save(data.events.filter((e) => !e.sample))}
                >
                  Clear sample events
                </button>
              )}
              <button
                onClick={() =>
                  desktop
                    ? desktop.widget()
                    : window.open(
                        "#widget",
                        "planner",
                        "popup,width=360,height=490",
                      )
                }
              >
                <PanelsTopLeft />
                Widget
              </button>
              <button
                className={page === "Settings" ? "active" : ""}
                onClick={() => go("Settings")}
              >
                <Settings2 />
                Settings
              </button>
              <SidebarClock />
              {!calendar && (
                <button
                  className="identity"
                  aria-label="Personalize workspace"
                  onClick={customize}
                >
                  <span>
                    {(data.home?.name || "U")
                      .split(/\s+/)
                      .slice(0, 2)
                      .map((s) => s[0])
                      .join("")
                      .toUpperCase()}
                  </span>
                  <div>
                    <b>{data.home?.name || "My workspace"}</b>
                    <small>Local profile</small>
                  </div>
                  <ChevronRight />
                </button>
              )}
            </div>
          </aside>
          <main>
            {zen && (
              <button className="leaveZen" onClick={() => setZen(false)}>
                Exit focus view <kbd>Esc</kbd>
              </button>
            )}
            {collapsed && !zen && (
              <div className="open">
                <Icon
                  icon={PanelLeft}
                  label="Open sidebar"
                  onClick={() => toggle(false)}
                />
              </div>
            )}
            {page === "Dashboard" ? (
              <Dashboard {...work} />
            ) : page === "Projects" ? (
              <Projects
                key={target?.token || "projects"}
                target={target}
                {...work}
              />
            ) : page === "Notes desk" ? (
              <NotesDesk
                {...work}
                key={target?.token || "desk"}
                target={target}
              />
            ) : page === "Focus studio" ? (
              <FocusStudio {...work} />
            ) : page === "Weekly review" ? (
              <Review {...work} />
            ) : page === "Habits" ? (
              <Habits key={target?.token} target={target} {...work} />
            ) : page === "Week planner" ? (
              <WeekPlanner {...work} />
            ) : page === "Tasks" ? (
              <Tasks {...work} />
            ) : calendar ? (
              <Calendar
                work={work}
                {...{ day, setDay, view, mode, hidden, now, edit, save }}
                events={data.events}
                reveal={reveal}
                timetable={page === "Timetable"}
                classes={data.prefs.classes}
                setClasses={(classes) => pref({ classes })}
              />
            ) : page === "Settings" ? (
              <Settings {...{ data, update, pref, customize }} />
            ) : page === "Expenses" ? (
              <Finance
                wealth={data.wealth}
                key={target?.token}
                target={target?.date ? target : null}
                startBills={expensePanel === "bills"}
                startLimits={expensePanel === "limits"}
                allocations={data.allocations || {}}
                bills={data.bills || []}
                rows={data.rows}
                budgets={data.budgets || {}}
                update={update}
              />
            ) : page === "Journal" ? (
              <Journal />
            ) : (
              <Vault
                key={page}
                {...{
                  data,
                  page,
                  update,
                  go,
                  editEvent: edit,
                  openTitle,
                  logMedia,
                }}
              />
            )}
          </main>
          {task && (
            <TaskEditor {...work} task={task} close={() => openTask(null)} />
          )}
          {title && (
            <TitleEditor
              title={title}
              titles={data.titles}
              close={() => openTitle(null)}
              save={(t) => {
                if (
                  update({
                    ...(!t
                      ? {
                          viewings: data.viewings?.filter(
                            (v) => v.titleId !== title.id,
                          ),
                        }
                      : {}),
                    titles: [
                      ...(t ? [t] : []),
                      ...data.titles.filter((v) => v.id !== title.id),
                    ],
                  })
                )
                  openTitle(null);
              }}
            />
          )}
          {modal === "note" && <CaptureNote {...work} close={() => show("")} />}
          {timer !== null && (
            <FocusDialog {...work} initial={timer} close={() => focus(null)} />
          )}
          {modal === "customize" && (
            <Customize {...work} close={() => show("")} />
          )}
          {modal === "quick" && (
            <PlannerDialog
              action="quick"
              day={now}
              now={now}
              events={data.events}
              edit={edit}
              close={() => show("")}
            />
          )}
          {modal === "transaction" && (
            <QuickEntry {...work} close={() => show("")} />
          )}
          {modal === "search" && (
            <Commands
              {...work}
              pages={[...Object.keys(sections), "Settings"]}
              close={() => show("")}
            />
          )}
          {item && (
            <Editor
              item={item}
              linked={data.tasks?.find((t) => t.id === item.taskId)}
              changeTask={work.change}
              events={data.events}
              save={save}
              close={() => edit(null)}
            />
          )}
          {undo && (
            <div className="toast">
              {undo.tasks && Object.hasOwn(undo, "weekRules")
                ? "Week booked"
                : undo.events
                  ? "Calendar updated"
                  : undo.tasks
                    ? "Deadlines updated"
                    : "WatchVault updated"}
              <button onClick={() => update(undo)}>
                <Undo2 />
                Undo
              </button>
            </div>
          )}
          {notice && (
            <div className="toast" role="alert">
              {notice}
              <Icon icon={X} label="Dismiss" onClick={() => notify("")} />
            </div>
          )}
        </>
      )}
    </div>
  );
}
class ProfileBoundary extends React.Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="app">
        <section className="content">
          <h1>Unified could not open this profile</h1>
          <p>
            Your stored profile has not been reset. Restart the app or save a
            copy for recovery.
          </p>
          <button
            onClick={() => {
              const raw = desktop
                ? desktop.read()
                : localStorage.getItem(storage);
              if (!raw) return;
              const link = document.createElement("a");
              link.href = URL.createObjectURL(
                new Blob([raw], { type: "application/json" }),
              );
              link.download = "Unified-recovery.json";
              link.click();
            }}
          >
            Download profile copy
          </button>
        </section>
      </div>
    );
  }
}
createRoot(document.querySelector("#root")).render(
  <ProfileBoundary>
    <App />
  </ProfileBoundary>,
);
