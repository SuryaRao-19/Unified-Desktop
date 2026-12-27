import {
  JumpToDate,
  DueChips,
  CatchUp,
  YearView,
  TaskShelf,
  Templates,
  ViewOptions,
  EventActions,
} from "./calendarTools.jsx";
import {
  dueMarkers,
  yearDays,
  yearIndex,
  weekNumber,
  zoneLabel,
  loadSummary,
  draftCopy,
} from "./calendarTools.js";
import { defaultWeek, candidates } from "./week.js";
import {
  ChevronDown,
  ListTodo,
  LayoutTemplate,
  SlidersHorizontal,
  CalendarRange,
  CircleCheck,
} from "lucide-react";
import { durationText } from "./planning";
import { CalendarImport } from "./calendarImport";
import { Upload } from "lucide-react";
import React, { useState, useRef, useLayoutEffect, useEffect } from "react";
import {
  Plus,
  Search,
  Repeat2,
  Zap,
  Timer,
  Download,
  MapPin,
} from "lucide-react";
import {
  date,
  add,
  month,
  key,
  monday,
  days,
  fmt,
  schedule,
  layout,
  time,
  clock,
  types,
  change,
} from "./model";
import { Icon, Arrows, Select, Stats } from "./ui";
import { portions, periodText } from "./planning";
import { DayPlan } from "./dayPlan";
import { PlannerDialog } from "./eventEditor";
export { Editor } from "./eventEditor";
const weekday = (d) => fmt(d, { weekday: "short" });
const first = (d) => new Date(d.getFullYear(), d.getMonth(), 1);
const grid = (d) => {
  const start = monday(first(d));
  return days(start, add(start, 35).getMonth() === d.getMonth() ? 42 : 35);
};
const paint = (e) => "tone t" + types.indexOf(e.type);
export function Mini({ day, setDay, now }) {
  return (
    <div className="mini">
      <header>
        <b>{fmt(day, { month: "long", year: "numeric" })}</b>
        <Arrows move={(n) => setDay(month(day, n))} />
      </header>
      <div className="weeks">
        {Array.from("MTWTFSS", (x, i) => (
          <small key={i}>{x}</small>
        ))}
        {grid(day).map((d) => (
          <button
            key={key(d)}
            aria-label={key(d)}
            className={
              key(d) === key(day)
                ? "chosen"
                : key(d) === key(now)
                  ? "current"
                  : d.getMonth() !== day.getMonth()
                    ? "faded"
                    : ""
            }
            onClick={() => setDay(d)}
          >
            {d.getDate()}
          </button>
        ))}
      </div>
    </div>
  );
}
function Agenda({ events, day, edit, now }) {
  const [q, search] = useState(""),
    [filter, choose] = useState("All");
  const upcoming = (d) =>
    schedule(events, d).filter(
      (e) => new Date(e.on + "T" + time(e.start)) >= now,
    );
  const week = days(now, 7).flatMap(upcoming);
  const list = days(day, 31)
    .flatMap((d) => schedule(events, d))
    .filter(
      (e) =>
        (e.title + " " + e.notes + " " + (e.location || ""))
          .toLowerCase()
          .includes(q.toLowerCase()) &&
        (filter === "All" ||
          (filter === "Pending"
            ? new Date(e.on + "T" + time(e.start)) >= now
            : ["Exam", "Deadline"].includes(e.type))),
    );
  return (
    <section className="content agenda">
      <Stats
        values={{
          Today: schedule(events, now).length,
          "Next 7 days": week.length,
          "Up next": week[0]?.title || "All clear",
        }}
      />

      <header>
        <input
          autoFocus
          aria-label="Search events"
          placeholder="Search events, notes and locations"
          value={q}
          onChange={(e) => search(e.target.value)}
        />
        <Select
          options={["All", "Exams & Deadlines", "Pending"]}
          value={filter}
          onChange={(e) => choose(e.target.value)}
        />
      </header>
      <small>31 days from {day.toDateString()}</small>
      {list.map((e) => (
        <button
          className={"row " + paint(e)}
          key={e.id + e.on}
          onClick={() => edit(e)}
        >
          <span>
            {fmt(date(e.on), {
              weekday: "short",
              month: "short",
              day: "numeric",
            })}
          </span>
          <span>{periodText(e)}</span>
          <div>
            <b>{e.title}</b>
            {e.location && (
              <small>
                <MapPin />
                {e.location}
              </small>
            )}
          </div>
          <strong>{e.type}</strong>
        </button>
      ))}
      {!list.length && <article>No matching events in this period.</article>}
    </section>
  );
}
function Timeline({
  dates,
  now,
  events,
  create,
  edit,
  save,
  all,
  reveal,
  work,
  context,
  selected,
  taskDrop,
}) {
  const { scale: hour = 72, zone, shade = true } = work.data.prefs;
  const rules = work.data.weekRules || defaultWeek;
  const toPixels = (minute) => (minute * hour) / 60;
  const snap = (y, step = 15) =>
    Math.max(0, Math.min(1440, Math.round(((y / hour) * 60) / step) * step));
  const [hover, setHover] = useState(null);
  function dropPosition(ev, d) {
    const y = ev.clientY - ev.currentTarget.getBoundingClientRect().top;
    return { d, start: Math.min(1425, snap(y)) };
  }
  const ref = useRef(),
    drag = useRef(null);
  const [preview, show] = useState(null);
  useLayoutEffect(() => {
    ref.current.scrollTop = hour * 7.5;
  }, [hour]);
  useLayoutEffect(() => {
    if (!reveal) return;
    const top = toPixels(reveal.start);
    const view = ref.current;
    if (top < view.scrollTop || top + hour > view.scrollTop + view.clientHeight)
      view.scrollTop = Math.max(0, top - hour);
  }, [reveal]);
  function begin(ev, d, item, kind) {
    if (ev.button !== 0 || ev.pointerType === "touch") return;
    ev.stopPropagation();
    const column = ev.currentTarget.closest(".column");
    const y = ev.clientY - column.getBoundingClientRect().top;
    const start = item
      ? item.start
      : Math.min(1425, Math.floor((y / hour) * 4) * 15);
    drag.current = {
      duplicate: ev.altKey || ev.ctrlKey,
      kind,
      item,
      d,
      start,
      originX: ev.clientX,
      originY: ev.clientY,
      offset: y - toPixels(start),
      target: column,
    };
    column.setPointerCapture(ev.pointerId);
  }
  function move(ev) {
    const current = drag.current;
    if (!current || current.item?.original) return;
    const { kind, item, d, start, offset, originX, originY, target } = current;
    if (
      !current.moved &&
      Math.hypot(ev.clientX - originX, ev.clientY - originY) < 5
    )
      return;
    const box = target.getBoundingClientRect();
    const y = ev.clientY - box.top;
    const cursor = snap(y);
    let next;
    if (kind === "resize")
      next = { d, start, end: Math.max(start + 15, cursor) };
    else if (kind === "move") {
      const duration = item.end - item.start;
      const from = Math.min(1440 - duration, snap(y - offset));
      const index = dates.findIndex((day) => key(day) === key(d));
      const dest = Math.min(
        dates.length - 1,
        Math.max(0, index + Math.floor((ev.clientX - box.left) / box.width)),
      );
      next = { d: dates[dest], start: from, end: from + duration };
    } else
      next = {
        d,
        start: Math.min(start, cursor),
        end: Math.max(start + 15, cursor),
      };
    current.moved = next;
    show(next);
  }
  function finish() {
    const current = drag.current;
    if (!current) return;
    const { item, d, start, moved } = current;
    drag.current = null;
    show(null);
    if (item?.original) {
      edit(item.original);
      return;
    }
    if (!moved) {
      if (item) edit(item);
      else create(d, start);
      return;
    }
    if (!item) {
      create(moved.d, moved.start, moved.end);
      return;
    }
    const next = {
      ...item,
      date: key(moved.d),
      start: moved.start,
      end: moved.end,
      sample: false,
    };
    delete next.on;
    delete next.lane;
    delete next.columns;
    if (current.duplicate && current.kind === "move") {
      save([
        ...all,
        { ...draftCopy(next, next.date), id: crypto.randomUUID() },
      ]);
    } else save(change(all, item, next, true));
  }
  function cancel() {
    drag.current = null;
    show(null);
  }
  return (
    <div className="scroll" ref={ref}>
      <div
        className="timeline"
        style={{ height: hour * 24, "--hour": hour + "px" }}
      >
        <div className="axis">
          {Array.from({ length: 23 }, (_, i) => (
            <small key={i} style={{ top: (i + 1) * hour }}>
              {clock((i + 1) * 60)}
              {zone && <em>{zoneLabel(selected, (i + 1) * 60, zone)}</em>}
            </small>
          ))}
        </div>
        {dates.map((d) => (
          <div
            className={"column " + (key(d) === key(now) ? "today" : "")}
            key={key(d)}
            onDragOver={(ev) => {
              if (
                !taskDrop ||
                !ev.dataTransfer.types.includes("application/x-unified-task")
              )
                return;
              ev.preventDefault();
              setHover(dropPosition(ev, d));
            }}
            onDragLeave={(ev) => {
              if (!ev.currentTarget.contains(ev.relatedTarget)) setHover(null);
            }}
            onDrop={(ev) => {
              ev.preventDefault();
              setHover(null);
              const id = ev.dataTransfer.getData("application/x-unified-task");
              const task = candidates(work.data).find((t) => t.id === id);
              if (task && taskDrop)
                work.place(task, d, dropPosition(ev, d).start);
            }}
            onPointerDown={(ev) => begin(ev, d, null, "create")}
            onPointerMove={move}
            onPointerUp={finish}
            onPointerCancel={cancel}
            onClick={(ev) => {
              if (ev.nativeEvent.pointerType === "touch")
                create(
                  d,
                  Math.floor(
                    ((ev.clientY -
                      ev.currentTarget.getBoundingClientRect().top) /
                      hour) *
                      2,
                  ) * 30,
                );
            }}
          >
            {shade && (
              <div
                className="afterHours"
                style={{
                  "--begin": toPixels(rules.start) + "px",
                  "--finish": toPixels(rules.end) + "px",
                }}
                data-off={!rules.weekends && [0, 6].includes(d.getDay())}
              />
            )}
            {hover && taskDrop && key(hover.d) === key(d) && (
              <div className="dropTime" style={{ top: toPixels(hover.start) }}>
                {clock(hover.start)}
              </div>
            )}
            {layout(portions(events, d)).map((e) => (
              <button
                key={e.id + e.on}
                className={
                  "slot " + paint(e) + (e.end - e.start < 45 ? " short" : "")
                }
                style={{
                  top: toPixels(e.start) + 1,
                  height: Math.max(16, toPixels(e.end - e.start) - 3),
                  left: "calc(" + (100 * e.lane) / e.columns + "% + 3px)",
                  width: "calc(" + 100 / e.columns + "% - 6px)",
                }}
                onContextMenu={(ev) => {
                  ev.preventDefault();
                  context(e.original || e);
                }}
                onKeyDown={(ev) => {
                  if (ev.key === "F10" && ev.shiftKey) {
                    ev.preventDefault();
                    context(e.original || e);
                  }
                }}
                onPointerDown={(ev) => begin(ev, d, e, "move")}
                onClick={(ev) => {
                  ev.stopPropagation();
                  if (ev.detail === 0 || ev.nativeEvent.pointerType === "touch")
                    edit(e.original || e);
                }}
                title={[e.title, periodText(e.original || e), e.location]
                  .filter(Boolean)
                  .join(" · ")}
              >
                <b>
                  {e.taskId && <CircleCheck />}
                  {e.continued && "↳ "}
                  {e.title} {e.repeat !== "Never" && <Repeat2 size={11} />}
                </b>
                <span>{periodText(e.original || e)}</span>
                {e.location && e.end - e.start >= 60 && (
                  <span className="placeText">
                    <MapPin />
                    {e.location}
                  </span>
                )}
                {!e.original && (
                  <span
                    className="resize"
                    aria-hidden="true"
                    onPointerDown={(ev) => begin(ev, d, e, "resize")}
                  />
                )}
              </button>
            ))}
            {preview && key(preview.d) === key(d) && (
              <div
                className="ghost"
                style={{
                  top: toPixels(preview.start),
                  height: toPixels(preview.end - preview.start),
                }}
              >
                {time(preview.start)} – {time(preview.end)}
              </div>
            )}
            {key(now) === key(d) && (
              <div
                className="marker"
                style={{ top: (now.getHours() + now.getMinutes() / 60) * hour }}
              />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
export function Calendar({
  work,
  day,
  setDay,
  view,
  mode,
  events,
  hidden,
  now,
  edit,
  save,
  classes,
  setClasses,
  timetable,
  reveal,
}) {
  const [tray, toggleTray] = useState(false);
  const [menu, context] = useState(null);
  const timeView = !["Year", "Agenda", "Month"].includes(view);
  const showTray = tray && !timetable && timeView;
  const [action, dialog] = useState(null);
  const visible = events.filter((e) =>
    timetable ? e.type === "Class" : !hidden.includes(e.type),
  );
  const dates =
    view === "Day"
      ? [day]
      : view === "3 days"
        ? days(day, 3)
        : view === "Work week"
          ? days(monday(day), 5)
          : days(monday(day), 7);
  const exportDays =
    view === "Year"
      ? yearDays(day)
      : view === "Agenda"
        ? days(day, 31)
        : view === "Month"
          ? days(
              first(day),
              new Date(day.getFullYear(), day.getMonth() + 1, 0).getDate(),
            )
          : dates;
  const markers = timetable ? new Map() : dueMarkers(work.data);
  const allDay = dates.map((d) => schedule(visible, d).filter((e) => e.allDay));
  const index = view === "Year" ? yearIndex(visible, exportDays) : null;
  const total = index
    ? [...index.values()].reduce((sum, list) => sum + list.length, 0)
    : exportDays.reduce((sum, d) => sum + schedule(visible, d).length, 0);
  const { minutes, conflicts, plans } = loadSummary(visible, dates);
  const span =
    exportDays.length === 1
      ? fmt(day, { weekday: "long", day: "numeric", month: "short" })
      : fmt(exportDays[0], { month: "short", day: "numeric" }) +
        " – " +
        fmt(exportDays.at(-1), { month: "short", day: "numeric" });

  const move = (n) =>
    setDay(
      view === "Year"
        ? month(day, n * 12)
        : view === "Month"
          ? month(day, n)
          : add(
              day,
              n *
                (view === "Day"
                  ? 1
                  : view === "Agenda"
                    ? 31
                    : view === "3 days"
                      ? 3
                      : 7),
            ),
    );
  const create = (d, m = 540, end = Math.min(1440, m + 60)) =>
    edit({
      date: key(d),
      start: m,
      end,
      type: timetable
        ? "Class"
        : types.find((t) => !hidden.includes(t)) || "Personal",
      alert: 15,
      repeat: timetable ? "Weekly" : "Never",
    });
  useEffect(() => {
    function shortcut(e) {
      if (
        document.querySelector("dialog[open]") ||
        e.target.matches("input,select,textarea") ||
        e.ctrlKey ||
        e.altKey ||
        e.metaKey
      )
        return;
      const views = {
        y: "Year",
        d: "Day",
        w: "Week",
        m: "Month",
        a: "Agenda",
        "/": "Agenda",
      };
      const k = e.key.toLowerCase();
      if (k === "j") {
        e.preventDefault();
        dialog("jump");
      } else if (k === "b" && !timetable) {
        toggleTray((v) => !v);
        if (!timeView) mode("Week");
      } else if (k === "3") mode("3 days");
      else if (k === "q") {
        e.preventDefault();
        dialog("quick");
      } else if (k === "f") {
        e.preventDefault();
        dialog("free");
      } else if (views[k]) {
        e.preventDefault();
        mode(views[k]);
        if (k === "/")
          requestAnimationFrame(() =>
            document.querySelector('[aria-label="Search events"]')?.focus(),
          );
      } else if (k === "t") setDay(add(now, 0));
      else if (k === "c") create(day);
      else if (k === "arrowleft") move(-1);
      else if (k === "arrowright") move(1);
    }
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  });
  const zone = Intl.DateTimeFormat("en", { timeZoneName: "shortOffset" })
    .formatToParts(day)
    .find((p) => p.type === "timeZoneName").value;
  return (
    <>
      {menu && (
        <EventActions work={work} entry={menu} close={() => context(null)} />
      )}
      {action === "jump" ? (
        <JumpToDate
          day={day}
          now={now}
          close={() => dialog(null)}
          move={(d) => {
            setDay(d);
            if (view === "Work week" && [0, 6].includes(d.getDay()))
              mode("Week");
            dialog(null);
          }}
        />
      ) : action === "catchup" ? (
        <CatchUp work={work} close={() => dialog(null)} />
      ) : action === "display" ? (
        <ViewOptions {...{ work, day }} close={() => dialog(null)} />
      ) : action === "templates" ? (
        <Templates {...{ work, day }} close={() => dialog(null)} />
      ) : action === "import" ? (
        <CalendarImport
          events={events}
          save={save}
          close={() => dialog(null)}
        />
      ) : (
        action && (
          <PlannerDialog
            action={action}
            close={() => dialog(null)}
            rules={work.data.weekRules || defaultWeek}
            dates={exportDays}
            {...{ day, events, visible, now, edit, timetable }}
          />
        )
      )}
      <header className="toolbar">
        <div>
          <h1>
            <button
              className="dateJump"
              title="Jump to date (J)"
              aria-label="Jump to date"
              onClick={() => dialog("jump")}
            >
              {timetable
                ? "Timetable"
                : view === "Year"
                  ? day.getFullYear()
                  : fmt(day, { month: "long", year: "numeric" })}
              <ChevronDown />
            </button>
          </h1>
          <small className="calRange">
            {span} · {total} {total === 1 ? "event" : "events"}
          </small>
        </div>
        <Arrows move={move} />
        <button className="outline" onClick={() => setDay(add(now, 0))}>
          Today
        </button>
        <div className="spacer" />
        {timetable && (
          <button className="outline" onClick={() => setClasses(!classes)}>
            Alerts {classes ? "on" : "off"}
          </button>
        )}
        <div className="line planningTools">
          <Icon icon={Zap} label="Quick add" onClick={() => dialog("quick")} />
          <button
            className="find"
            onClick={() => dialog("free")}
            aria-label="Find time"
            title="Find time"
          >
            <Timer />
            <span>Find time</span>
          </button>
          <Icon
            icon={Upload}
            label="Import calendar"
            onClick={() => dialog("import")}
          />{" "}
          <Icon
            icon={Download}
            label="Export schedule"
            onClick={() => dialog("export")}
          />
          <Icon
            icon={Search}
            label="Search agenda"
            onClick={() => {
              mode("Agenda");
              requestAnimationFrame(() =>
                document.querySelector('[aria-label="Search events"]')?.focus(),
              );
            }}
          />
        </div>
        <Select
          aria-label="Calendar view"
          value={view}
          onChange={(e) => mode(e.target.value)}
          options={[
            "Day",
            "3 days",
            "Work week",
            "Week",
            "Month",
            "Year",
            "Agenda",
          ]}
        />
        <button className="primary" onClick={() => create(day)}>
          <Plus /> {timetable ? "New class" : "New event"}
        </button>
      </header>
      <div className="studioBar">
        <div className="studioMetric">
          <CalendarRange />
          <b>{timeView ? "Week " + weekNumber(day) : view}</b>
          {timeView && (
            <>
              <span>{durationText(minutes)} booked</span>
              {conflicts > 0 && (
                <button
                  onClick={() => {
                    setDay(dates[plans.findIndex((p) => p.doubleBooked)]);
                    mode("Day");
                    toggleTray(false);
                  }}
                >
                  Overlap · {conflicts}d
                </button>
              )}
            </>
          )}
        </div>
        <div className="spacer" />
        <Icon icon={Search} label="Quick search" onClick={work.commands} />
        <button
          onClick={() => dialog("templates")}
          aria-label="Event templates"
        >
          <LayoutTemplate />
          <span>Templates</span>
        </button>
        <button onClick={() => dialog("display")} aria-label="Calendar display">
          <SlidersHorizontal />
          <span>Display</span>
        </button>
        {!timetable && (
          <button
            aria-label="Task tray"
            aria-pressed={showTray}
            onClick={() => {
              if (!timeView) mode("Week");
              toggleTray(!showTray);
            }}
          >
            <ListTodo />
            <span>Task tray</span>
            <b>{candidates(work.data).length}</b>
          </button>
        )}
      </div>
      {view === "Year" ? (
        <YearView
          allDates={exportDays}
          index={index}
          now={now}
          open={(d) => {
            setDay(d);
            mode("Day");
            toggleTray(false);
          }}
        />
      ) : view === "Agenda" ? (
        <Agenda events={visible} {...{ now, day, edit }} />
      ) : view === "Month" ? (
        <div
          className="month"
          style={{
            gridTemplateRows:
              "36px repeat(" + grid(day).length / 7 + ",minmax(90px,1fr))",
          }}
        >
          {dates.map((d) => (
            <small key={key(d)}>{weekday(d)}</small>
          ))}
          {grid(day).map((d) => (
            <div
              key={key(d)}
              className={d.getMonth() !== day.getMonth() ? "outside" : ""}
              onClick={() => {
                setDay(d);
                create(d);
              }}
            >
              <button
                className={key(now) === key(d) ? "chosen" : ""}
                onClick={(e) => {
                  e.stopPropagation();
                  setDay(d);
                  mode("Day");
                }}
              >
                {d.getDate()}
              </button>
              <DueChips list={markers.get(key(d))} work={work} />
              {schedule(visible, d).map((e) => (
                <button
                  key={e.id}
                  className={"chip " + paint(e)}
                  onClick={(ev) => {
                    ev.stopPropagation();
                    edit(e);
                  }}
                >
                  {e.allDay ? "" : time(e.start)} {e.title}
                </button>
              ))}
            </div>
          ))}
        </div>
      ) : (
        <div className="timeWorkspace">
          <div
            className={"timeBody" + (work.data.prefs.zone ? " twoZones" : "")}
          >
            <div className="daynames">
              <small>
                {zone}
                {work.data.prefs.zone && (
                  <em title={work.data.prefs.zone}>
                    {work.data.prefs.zone
                      .split("/")
                      .at(-1)
                      .replaceAll("_", " ")}
                  </em>
                )}
              </small>
              {dates.map((d, i) => (
                <button
                  key={key(d)}
                  className={
                    key(d) === key(now)
                      ? "current"
                      : key(d) === key(day)
                        ? "picked"
                        : ""
                  }
                  onClick={() => {
                    setDay(d);
                    mode("Day");
                  }}
                >
                  {work.data.prefs.loads !== false && (
                    <span
                      className="loadMark"
                      title={durationText(plans[i].minutes) + " booked"}
                    >
                      <span
                        style={{
                          width: Math.min(100, plans[i].minutes / 4.8) + "%",
                        }}
                      />
                    </span>
                  )}
                  {weekday(d)}
                  <b className={key(d) === key(now) ? "chosen" : ""}>
                    {d.getDate()}
                  </b>
                </button>
              ))}
            </div>
            {allDay.some(
              (list, i) => list.length > 0 || markers.has(key(dates[i])),
            ) && (
              <div className="allDay">
                <small>All day</small>
                {allDay.map((list, i) => (
                  <div key={key(dates[i])}>
                    <DueChips list={markers.get(key(dates[i]))} work={work} />
                    {list.map((e) => (
                      <button
                        className={"chip " + paint(e)}
                        key={e.id}
                        onClick={() => edit(e)}
                      >
                        {e.title}
                      </button>
                    ))}
                  </div>
                ))}
              </div>
            )}
            <Timeline
              work={work}
              context={context}
              selected={day}
              taskDrop={showTray}
              dates={dates}
              events={visible}
              all={events}
              reveal={reveal}
              {...{ create, edit, save, now }}
            />
          </div>
          {showTray ? (
            <TaskShelf
              review={() => dialog("catchup")}
              work={work}
              day={day}
              close={() => toggleTray(false)}
            />
          ) : (
            view === "Day" && (
              <DayPlan {...{ visible, events, day, edit, now, create }} />
            )
          )}
        </div>
      )}
    </>
  );
}
