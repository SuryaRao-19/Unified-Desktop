import React, { useState } from "react";
import {
  Copy,
  Trash2,
  Clock3,
  MapPin,
  TriangleAlert,
  CalendarCheck2,
  Zap,
  Download,
  ArrowRight,
} from "lucide-react";
import {
  key,
  date,
  time,
  clock,
  minutes,
  fmt,
  change,
  changeFollowing,
  types,
  repeats,
} from "./model";
import {
  overlap,
  available,
  periodText,
  parseQuick,
  calendarFile,
} from "./planning";
import { weekWindows, defaultWeek } from "./week.js";
import { Icon, Modal, Select } from "./ui";

export function Editor({ item, events, save, close, linked, changeTask }) {
  const existing = !!item.id,
    recurring = existing && item.repeat !== "Never";
  const [one, scope] = useState(recurring),
    [err, error] = useState("");
  const [allDay, full] = useState(!!item.allDay);
  const [day, choose] = useState(item.on || item.date);
  const [start, setStart] = useState(item.allDay ? 540 : item.start);
  const [end, setEnd] = useState(item.allDay ? 600 : item.end);
  const [overnight, across] = useState(item.end > 1440);
  const [repeat, cycle] = useState(item.repeat);
  const [future, setFuture] = useState(false);
  const [weekdays, setDays] = useState(
    item.weekdays || [date(item.on || item.date).getDay()],
  );
  const [skip, setSkip] = useState(item.skip || []);
  const [alert, remind] = useState(item.alert);
  const [type, category] = useState(item.type);
  const clashes = overlap(events, { ...item, date: day, start, end, allDay });
  function switchScope(value) {
    scope(value === "one");
    setFuture(value === "future");
    choose(value !== "all" ? item.on : item.date);
  }
  function toggleDay(value) {
    full(value);
    if (value) remind(-1);
  }
  function submit(ev) {
    ev.preventDefault();
    const form = ev.currentTarget;
    const copy = ev.nativeEvent.submitter?.name === "duplicate";
    const f = Object.fromEntries(new FormData(form));
    if (!f.title.trim()) return error("Add an event name.");
    if (!allDay && (end <= start || end - start > 1440))
      return error("Choose an end time within 24 hours of the start.");
    if (
      !one &&
      !copy &&
      repeat === "Custom days" &&
      !weekdays.includes(date(day).getDay())
    )
      return error(
        "Include the starting weekday or choose another start date.",
      );
    const next = {
      ...item,
      id: copy || !item.id ? crypto.randomUUID() : item.id,
      title: f.title.trim(),
      date: day,
      location: f.location.trim(),
      notes: f.notes,
      start: allDay ? 0 : start,
      end: allDay ? 1440 : end,
      allDay,
      alert,
      type,
      repeat: one || copy ? "Never" : repeat,
      until: one || copy ? "" : f.until || "",
      interval:
        one || copy || repeat === "Never" ? undefined : Number(f.interval || 1),
      weekdays: one || copy || repeat !== "Custom days" ? undefined : weekdays,
      skip: one || copy || repeat === "Never" ? [] : skip,
      sample: false,
    };
    if (copy) {
      next.skip = [];
      delete next.taskId;
      delete next.sourceUid;
    }
    delete next.on;
    if (future && !copy) return save(changeFollowing(events, item, next));
    save(change(events, existing && !copy ? item : null, next, one));
  }
  function shiftStart(value) {
    if (!value) return;
    const from = minutes(value),
      to = from + Math.max(1, end - start);
    setStart(from);
    setEnd(to);
    across(to > 1440);
  }
  function changeEnd(value) {
    if (!value) return;
    const m = minutes(value);
    setEnd(overnight ? m + 1440 : m || 1440);
  }
  return (
    <Modal title={existing ? "Edit event" : "New event"} close={close}>
      <form onSubmit={submit} className="eventForm">
        {linked && (
          <div className="linkedTask line">
            <span>Task · {linked.status}</span>
            <button
              type="button"
              onClick={() =>
                changeTask({
                  ...linked,
                  status: linked.status === "Done" ? "To do" : "Done",
                })
              }
            >
              {linked.status === "Done" ? "Reopen task" : "Complete task"}
            </button>
          </div>
        )}
        <label className="eventTitle">
          <span className="sr">Title</span>
          <input
            aria-label="Title"
            name="title"
            maxLength="150"
            required
            placeholder="Give your event a title"
            defaultValue={item.title}
          />
        </label>
        <div
          className="line wrap colorChoice"
          role="group"
          aria-label="Calendar"
        >
          {types.map((name, i) => (
            <button
              type="button"
              className={"tone t" + i}
              key={name}
              aria-pressed={name === type}
              onClick={() => category(name)}
            >
              <i />
              {name}
            </button>
          ))}
        </div>
        {recurring && (
          <label>
            Apply to
            <select
              value={one ? "one" : future ? "future" : "all"}
              onChange={(e) => switchScope(e.target.value)}
            >
              <option value="one">This occurrence</option>
              {item.on > item.date && (
                <option value="future">This and following</option>
              )}
              <option value="all">Entire series</option>
            </select>
          </label>
        )}
        <div className="pair">
          <label>
            {recurring && !one ? "Series starts" : "Date"}
            <input
              type="date"
              name="date"
              required
              value={day}
              onChange={(e) => choose(e.target.value)}
            />
          </label>
          <label className="tick">
            <input
              type="checkbox"
              checked={allDay}
              onChange={(e) => toggleDay(e.target.checked)}
            />{" "}
            All day
          </label>
        </div>
        {!allDay && (
          <>
            <div className="pair">
              <label>
                Starts
                <input
                  type="time"
                  value={time(start)}
                  required
                  onChange={(e) => shiftStart(e.target.value)}
                />
              </label>
              <label>
                Ends
                <input
                  type="time"
                  value={time(end % 1440)}
                  required
                  onChange={(e) => changeEnd(e.target.value)}
                />
              </label>
            </div>
            <div className="line">
              <small className="line">
                <Clock3 />
                {end > start ? end - start + " min" : "Check duration"}
              </small>
              <div className="spacer" />
              <label className="tick">
                <input
                  type="checkbox"
                  checked={overnight}
                  onChange={(e) => {
                    across(e.target.checked);
                    setEnd(
                      e.target.checked
                        ? (end % 1440) + 1440
                        : end % 1440 || 1440,
                    );
                  }}
                />{" "}
                Ends next day
              </label>
            </div>
          </>
        )}
        {clashes.length > 0 && (
          <small className="conflict">
            <TriangleAlert />
            Overlaps {clashes.map((e) => e.title).join(", ")}. You can still
            save.
          </small>
        )}
        {clashes.length > 0 && end > start && (
          <div className="line wrap alternatives">
            {available(
              events.filter((e) => e.id !== item.id),
              date(day),
              end - start,
              start,
              1440,
            )
              .slice(0, 3)
              .map((g) => (
                <button
                  type="button"
                  key={g.start}
                  onClick={() => shiftStart(time(g.start))}
                >
                  Move to {clock(g.start)}
                </button>
              ))}
          </div>
        )}
        <label className="place">
          <MapPin />
          <input
            name="location"
            aria-label="Location"
            placeholder="Location or meeting link"
            maxLength="300"
            defaultValue={item.location}
          />
        </label>
        <div className="pair">
          <label>
            Remind me
            <select value={alert} onChange={(e) => remind(+e.target.value)}>
              {[-1, 0, 5, 15, 30, 60, 1440].map((n) => (
                <option value={n} key={n}>
                  {n < 0
                    ? "None"
                    : n === 0
                      ? "At start"
                      : n === 1440
                        ? "1 day before"
                        : n + " min before"}
                </option>
              ))}
            </select>
          </label>
          {!one && (
            <label>
              Repeat
              <Select
                name="repeat"
                options={item.taskId ? ["Never"] : repeats}
                value={repeat}
                onChange={(e) => cycle(e.target.value)}
              />
            </label>
          )}
        </div>
        {!one && repeat === "Custom days" && (
          <div className="dayPills">
            {[1, 2, 3, 4, 5, 6, 0].map((n) => (
              <button
                key={n}
                type="button"
                aria-pressed={weekdays.includes(n)}
                onClick={() =>
                  setDays(
                    weekdays.includes(n)
                      ? weekdays.filter((i) => i !== n)
                      : [...weekdays, n],
                  )
                }
              >
                {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][n]}
              </button>
            ))}
          </div>
        )}
        {!one && repeat !== "Never" && (
          <label>
            Repeat interval (
            {{ Daily: "days", Monthly: "months", Yearly: "years" }[repeat] ||
              "weeks"}
            )
            <input
              name="interval"
              type="number"
              min="1"
              max="99"
              required
              defaultValue={item.interval || 1}
            />
          </label>
        )}
        {!one && repeat !== "Never" && !!skip.length && (
          <details>
            <summary>Skipped dates · {skip.length}</summary>
            <small>Restoring a date keeps any separate edited copy.</small>
            <div className="line wrap">
              {skip.map((d) => (
                <button
                  type="button"
                  key={d}
                  onClick={() => setSkip(skip.filter((k) => k !== d))}
                >
                  Restore {d}
                </button>
              ))}
            </div>
          </details>
        )}
        {!one && repeat !== "Never" && (
          <label>
            Repeat through (optional)
            <input
              type="date"
              name="until"
              min={day}
              defaultValue={item.until}
            />
          </label>
        )}
        <label>
          Notes
          <textarea
            name="notes"
            defaultValue={item.notes}
            placeholder="Add details…"
          />
        </label>
        {one && <small>Changes apply to this occurrence only.</small>}
        {err && <strong role="alert">{err}</strong>}
        <footer>
          {existing && (
            <>
              <Icon
                label="Delete event"
                icon={Trash2}
                onClick={() =>
                  save(
                    future
                      ? changeFollowing(events, item, null)
                      : change(events, item, null, one),
                  )
                }
              />
            </>
          )}
          <button type="button" onClick={close}>
            Cancel
          </button>
          <button type="submit" className="primary">
            Save event
          </button>
          {existing && (
            <button
              className="copy"
              type="submit"
              name="duplicate"
              title="Save as a new one-time event"
              aria-label="Save as copy"
            >
              <Copy />
            </button>
          )}
        </footer>
      </form>
    </Modal>
  );
}

export function PlannerDialog({
  rules = defaultWeek,
  action,
  close,
  day,
  dates,
  events,
  visible,
  now,
  edit,
  timetable,
}) {
  const [text, write] = useState(""),
    [length, setLength] = useState(60),
    [weekends, include] = useState(rules.weekends);
  const [buffer, setBuffer] = useState(rules.buffer),
    [workingStart, setWorkingStart] = useState(rules.start),
    [workingEnd, setWorkingEnd] = useState(rules.end);

  const [from, start] = useState(key(day) < key(now) ? key(now) : key(day));
  const quick = parseQuick(text, day, now);
  function open(entry) {
    close();
    edit({
      type: timetable ? "Class" : "Personal",
      alert: entry.allDay ? -1 : 15,
      repeat: timetable ? "Weekly" : "Never",
      ...entry,
    });
  }
  if (action === "quick")
    return (
      <Modal title="Quick add" close={close}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (quick) open(quick);
          }}
        >
          <label>
            Event, date and time
            <input
              value={text}
              placeholder="Study tomorrow at 4pm for 90 min"
              maxLength={150}
              onChange={(e) => write(e.target.value)}
            />
          </label>
          {quick ? (
            <article className="quickResult">
              <h3>{quick.title}</h3>
              <p>
                {[
                  date(quick.date).toDateString(),
                  periodText(quick),
                  quick.type,
                  quick.location,
                  quick.interval === 2 ? "Every other week" : quick.repeat,
                  quick.alert !== undefined
                    ? "Remind " + quick.alert + " min before"
                    : "",
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            </article>
          ) : (
            <>
              <small>
                Try a phrase below. Omit the date to use the selected day. Use a
                weekday, tomorrow or YYYY-MM-DD.
              </small>
              {[
                "Study tomorrow at 4pm for 90 min",
                "Dentist Friday at 10:30am",
                "Sync every Monday 9am-10am #Work @ Studio",
                "Walk in 30 minutes for 20m",
                "Day off tomorrow all day",
              ].map((q) => (
                <button
                  className="example"
                  key={q}
                  type="button"
                  onClick={() => write(q)}
                >
                  <Zap />
                  {q}
                </button>
              ))}
            </>
          )}
          <footer>
            <button className="primary" disabled={!quick}>
              Review event <ArrowRight />
            </button>
          </footer>
        </form>
      </Modal>
    );
  if (action === "free") {
    const gaps = weekWindows(
      events,
      from,
      { ...rules, weekends, start: workingStart, end: workingEnd, buffer },
      now,
    )
      .flatMap((w) =>
        w.gaps.map(([a, b]) => ({
          day: date(w.day),
          start: Math.ceil(a / 15) * 15,
          end: b,
        })),
      )
      .filter((g) => g.end - g.start >= length);
    return (
      <Modal title="Find time" close={close}>
        <div className="gapForm">
          <p>
            Free blocks over seven days, starting on quarter hours. Includes
            hidden calendars. All-day entries keep your hours open.
          </p>
          <div className="pair">
            <label>
              Starting on
              <input
                type="date"
                value={from}
                onChange={(e) => start(e.target.value)}
              />
            </label>
            <label>
              Duration
              <select
                value={length}
                onChange={(e) => setLength(+e.target.value)}
              >
                {[15, 30, 45, 60, 90, 120, 180].map((n) => (
                  <option key={n} value={n}>
                    {n} minutes
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="pair">
            <label>
              Earliest start
              <input
                type="time"
                value={time(workingStart)}
                onChange={(e) =>
                  e.target.value && setWorkingStart(minutes(e.target.value))
                }
              />
            </label>
            <label>
              Latest end
              <input
                type="time"
                value={time(workingEnd % 1440)}
                onChange={(e) =>
                  e.target.value &&
                  setWorkingEnd(minutes(e.target.value) || 1440)
                }
              />
            </label>
          </div>
          {workingStart >= workingEnd && (
            <small role="alert">Select an end after your start time.</small>
          )}
          <label>
            Break around bookings
            <select value={buffer} onChange={(e) => setBuffer(+e.target.value)}>
              {[0, 5, 10, 15, 30].map((n) => (
                <option key={n} value={n}>
                  {n} min
                </option>
              ))}
            </select>
          </label>
          <label className="tick">
            <input
              type="checkbox"
              checked={weekends}
              onChange={(e) => include(e.target.checked)}
            />{" "}
            Include weekends
          </label>
          <div className="gaps">
            {gaps.map((g) => (
              <button
                key={key(g.day) + g.start}
                onClick={() =>
                  open({
                    date: key(g.day),
                    start: g.start,
                    end: g.start + length,
                  })
                }
              >
                <CalendarCheck2 />
                <b>
                  {fmt(g.day, {
                    weekday: "short",
                    month: "short",
                    day: "numeric",
                  })}
                </b>
                <span>
                  {clock(g.start)} – {clock(g.start + length)}
                </span>
                <ArrowRight />
              </button>
            ))}
            {!gaps.length && (
              <small>Try a shorter duration or another week.</small>
            )}
          </div>
        </div>
      </Modal>
    );
  }
  function download() {
    const file = calendarFile(visible, dates);
    const link = document.createElement("a");
    link.href = URL.createObjectURL(
      new Blob([file], { type: "text/calendar;charset=utf-8" }),
    );
    link.download = "Schedule-" + key(dates[0]) + ".ics";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    close();
  }
  return (
    <Modal title="Export schedule" close={close}>
      <div className="gapForm">
        <h3>
          {dates[0].toDateString()} – {dates.at(-1).toDateString()}
        </h3>
        <p>
          Export visible events starting in this period, including notes and
          locations. Repeating events become individual appointments in local
          time. The file is unencrypted.
        </p>
        <button className="primary" onClick={download}>
          <Download />
          Download .ics
        </button>
      </div>
    </Modal>
  );
}
