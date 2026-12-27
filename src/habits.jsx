import React, { useState } from "react";
import {
  Activity,
  BookOpen,
  Droplets,
  Brain,
  Footprints,
  Music2,
  Moon,
  Leaf,
  Check,
  Plus,
  Minus,
  Archive,
  ArchiveRestore,
  Flame,
  ArrowUpRight,
  Pencil,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Sprout,
  CalendarDays,
  Target,
} from "lucide-react";
import { Modal, Icon } from "./ui";
import { date, key, fmt, add, month, monday, days } from "./model";
import {
  weekdayNames,
  weekPattern,
  habitColors,
  habitSymbols,
  newHabit,
  latest,
  archived,
  scheduleHabit,
  archiveHabit,
  recordHabit,
  statusOn,
  streaks,
  habitMonth,
} from "./habits";
import "./habits.css";
const dayCount = (n) => n + (n === 1 ? " day" : " days");
const marks = [
  Activity,
  BookOpen,
  Droplets,
  Brain,
  Footprints,
  Music2,
  Moon,
  Leaf,
];
const shortcuts = [
  ["Read a chapter", "Book", 0, 1],
  ["Drink water", "Water", 3, 8],
  ["Take a walk", "Walk", 1, 1],
  ["Practice music", "Practice", 4, 1],
];
function Emblem({ h }) {
  const Mark = marks[habitSymbols.indexOf(h.symbol)];
  return (
    <span className="habitIcon" style={{ "--hc": h.color }}>
      <Mark />
    </span>
  );
}
function HabitForm({ item, save, remove, existing, today, close }) {
  const [h, edit] = useState(item),
    [rule, set] = useState({
      ...latest(item),
      from: existing ? today : latest(item).from,
    });
  function submit(e) {
    e.preventDefault();
    if (!h.name.trim() || !rule.days.length) return;
    save(
      scheduleHabit(
        { ...h, name: h.name.trim(), rules: existing ? h.rules : [] },
        { ...rule, goal: Number(rule.goal) },
      ),
    );
  }
  return (
    <Modal title={existing ? "Edit habit" : "New habit"} close={close}>
      <form className="habitForm" onSubmit={submit}>
        <div className="line">
          <Emblem h={h} />
          <input
            required
            aria-label="Habit name"
            placeholder="Name this habit"
            maxLength="90"
            value={h.name}
            onChange={(e) => edit({ ...h, name: e.target.value })}
          />
        </div>
        <div className="habitSymbols">
          {marks.map((I, i) => (
            <Icon
              key={i}
              label={habitSymbols[i] + " icon"}
              icon={I}
              aria-pressed={h.symbol === habitSymbols[i]}
              onClick={() => edit({ ...h, symbol: habitSymbols[i] })}
            />
          ))}
        </div>
        <div className="line wrap habitPalette">
          {habitColors.map((color, i) => (
            <button
              type="button"
              key={color}
              aria-label={
                ["Violet", "Teal", "Orange", "Blue", "Rose", "Olive"][i] +
                " habit color"
              }
              aria-pressed={color === h.color}
              style={{ background: color }}
              onClick={() => edit({ ...h, color })}
            >
              {h.color === color && <Check />}
            </button>
          ))}
        </div>
        <header>
          <h3>Repeat on</h3>
          <div className="line">
            <button
              type="button"
              onClick={() => set({ ...rule, days: weekPattern })}
            >
              Daily
            </button>
            <button
              type="button"
              onClick={() => set({ ...rule, days: weekPattern.slice(0, 5) })}
            >
              Weekdays
            </button>
          </div>
        </header>
        <div className="habitDays">
          {weekPattern.map((d, i) => (
            <button
              type="button"
              className={rule.days.includes(d) ? "active" : "outline"}
              key={d}
              aria-pressed={rule.days.includes(d)}
              onClick={() =>
                set({
                  ...rule,
                  days: weekPattern.filter((v) =>
                    v === d ? !rule.days.includes(d) : rule.days.includes(v),
                  ),
                })
              }
            >
              {weekdayNames[i]}
            </button>
          ))}
        </div>
        <div className="pair">
          <label>
            Daily target
            <input
              type="number"
              min="1"
              max="999"
              required
              value={rule.goal}
              onChange={(e) => set({ ...rule, goal: e.target.value })}
            />
          </label>
          {!existing && (
            <label>
              Start date
              <input
                type="date"
                required
                max={today}
                value={rule.from}
                onChange={(e) => set({ ...rule, from: e.target.value })}
              />
            </label>
          )}
        </div>
        <small>
          {existing
            ? "Schedule changes apply from today. Earlier days keep their original targets."
            : "Set a count of 1 for a simple daily check. You can record earlier days from the start date."}
        </small>
        <small>
          Habit names and check-ins are stored in your regular profile and
          unencrypted backups.
        </small>
        <footer>
          {existing && (
            <>
              <Icon
                label="Delete habit"
                icon={Trash2}
                onClick={() => remove(h)}
              />
              <button
                type="button"
                onClick={() => save(archiveHabit(item, today))}
              >
                <Archive />
                Archive
              </button>
            </>
          )}
          <button
            type="submit"
            className="primary"
            disabled={!h.name.trim() || !rule.days.length}
          >
            Save habit
          </button>
        </footer>
      </form>
    </Modal>
  );
}
function Counter({ h, day, today, save }) {
  const s = statusOn(h, day);
  if (day > today || !s.due)
    return <small>{!s.due ? "Rest day" : "Upcoming"}</small>;
  const set = (n) => save(recordHabit(h, day, n, today));
  return (
    <div className="counter" style={{ "--hc": h.color }}>
      {s.goal > 1 && (
        <>
          <Icon
            icon={Minus}
            label={"Decrease " + h.name}
            disabled={!s.count}
            onClick={() => set(s.count - 1)}
          />
          <b>
            {s.count}/{s.goal}
          </b>
          <Icon
            icon={Plus}
            label={"Increase " + h.name}
            disabled={s.done}
            onClick={() => set(s.count + 1)}
          />
        </>
      )}
      <button
        className="habitCheck"
        aria-pressed={s.done}
        aria-label={(s.done ? "Reset " : "Complete ") + h.name}
        onClick={() => set(s.done ? 0 : s.goal)}
      >
        <Check />
      </button>
    </div>
  );
}
function CalendarMap({ habits, selected, setDay, today, chosen, select }) {
  const period = selected.slice(0, 7);
  const target = habits.find((h) => h.id === chosen);
  const { calendar, total, done, rate } = habitMonth(
    target ? [target] : habits,
    period,
    today,
  );
  const first = date(period + "-01");
  return (
    <section
      className="habitPanel monthMap"
      style={{ "--hc": target?.color || "var(--accent)" }}
    >
      <header>
        <h3>{fmt(first, { month: "long", year: "numeric" })}</h3>
        <div className="line">
          <Icon
            icon={ChevronLeft}
            label="Previous habit month"
            onClick={() => setDay(key(month(date(selected), -1)))}
          />
          <Icon
            icon={ChevronRight}
            label="Next habit month"
            disabled={period >= today.slice(0, 7)}
            onClick={() =>
              setDay(
                key(month(date(selected), 1)) > today
                  ? today
                  : key(month(date(selected), 1)),
              )
            }
          />
        </div>
      </header>
      <select
        aria-label="Monthly habit"
        value={target?.id || ""}
        onChange={(e) => select(e.target.value)}
      >
        <option value="">All habits</option>
        {habits.map((h) => (
          <option key={h.id} value={h.id}>
            {h.name}
            {archived(h) ? " · Archived" : ""}
          </option>
        ))}
      </select>
      <div className="habitCalendar">
        {weekdayNames.map((d) => (
          <small key={d}>{d.slice(0, 1)}</small>
        ))}
        {Array.from({ length: (first.getDay() + 6) % 7 }, (_, i) => (
          <span key={i} />
        ))}
        {calendar.map(({ day, future, scheduled, complete }, i) => (
          <button
            key={day}
            className={selected === day ? "picked" : ""}
            style={{
              "--fill":
                scheduled && complete
                  ? Math.round(25 + (complete / scheduled) * 75) + "%"
                  : "0%",
            }}
            title={day + " · " + complete + " of " + scheduled}
            aria-label={"Review " + day}
            aria-pressed={selected === day}
            disabled={future}
            data-complete={scheduled > 0 && scheduled === complete}
            onClick={() => setDay(day)}
          >
            {i + 1}
          </button>
        ))}
      </div>
      <div className="heatScale">
        <small>Less</small>
        {[0, 40, 65, 100].map((n) => (
          <i key={n} style={{ "--fill": n + "%" }} />
        ))}
        <small>More</small>
      </div>
      <div className="habitRate">
        <small>Monthly completion</small>
        <strong>{rate === null ? "—" : rate + "%"}</strong>
      </div>
      <div className="meter">
        <i style={{ width: (rate || 0) + "%", background: "var(--hc)" }} />
      </div>
      <small>
        {done} of {total} targets met through{" "}
        {fmt(date(calendar.filter((d) => !d.future).at(-1)?.day || today), {
          month: "short",
          day: "numeric",
        })}
      </small>
      {target && (
        <div className="habitRate">
          <small>Best streak</small>
          <b>{dayCount(streaks(target, today).longest)}</b>
        </div>
      )}
    </section>
  );
}
function habitUpdate(data, h) {
  const items = data.habits || [];
  return {
    habits: items.some((t) => t.id === h.id)
      ? items.map((t) => (t.id === h.id ? h : t))
      : [...items, h],
  };
}
export function HabitStrip({ data, update, today, go }) {
  const due = (data.habits || []).filter((h) => statusOn(h, today).due);
  if (!due.length || data.home?.hideHabits) return null;
  const done = due.filter((h) => statusOn(h, today).done).length;
  return (
    <div className="habitPanel habitStrip">
      <button onClick={() => go("Habits")}>
        <Sprout />
        Today’s habits{" "}
        <small>
          {done}/{due.length}
        </small>
        <ArrowUpRight />
      </button>
      <div>
        {due.map((h) => {
          const s = statusOn(h, today);
          return (
            <button
              key={h.id}
              style={{ "--hc": h.color }}
              aria-pressed={s.done}
              title={h.name + " · " + s.count + "/" + s.goal}
              onClick={() =>
                update(
                  habitUpdate(
                    data,
                    recordHabit(h, today, s.done ? 0 : s.count + 1, today),
                  ),
                )
              }
            >
              {s.done ? <Check /> : <Plus />}
              <span>{h.name}</span>
              {s.goal > 1 && (
                <small>
                  {s.count}/{s.goal}
                </small>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
export function Habits({ today, data, update, target }) {
  const list = data.habits || [];
  const [item, edit] = useState(null),
    [chosen, select] = useState(target?.id || ""),
    [selected, setDay] = useState(today),
    [archive, show] = useState(target ? archived(target) : false);
  const active = list.filter((h) => !archived(h)),
    old = list.filter(archived);
  const visible = archive ? old : active;
  const progress = active.filter((h) => statusOn(h, today).due);
  const done = progress.filter((h) => statusOn(h, today).done).length;
  const week = days(monday(date(selected)), 7);
  const runs = new Map(active.map((h) => [h.id, streaks(h, today)]));
  function save(h) {
    if (update(habitUpdate(data, h))) {
      edit(null);
      if (archived(h)) select("");
    }
  }
  function remove(h) {
    if (
      confirm("Delete " + h.name + " and all its check-ins?") &&
      update({ habits: list.filter((v) => v.id !== h.id) })
    ) {
      edit(null);
      select("");
    }
  }
  return (
    <div className="content habitPage">
      <header className="wrap">
        <div>
          <h1>Habits</h1>
          <p>Build a routine, one day at a time.</p>
        </div>
        <div className="line wrap">
          <button className="outline" onClick={() => show(!archive)}>
            <Archive />
            {archive ? "Active habits" : "Archived (" + old.length + ")"}
          </button>
          <button
            className="primary"
            onClick={() => {
              show(false);
              edit(newHabit(today));
            }}
          >
            <Plus />
            New habit
          </button>
        </div>
      </header>
      <div className="habitHighlights">
        <section className="habitPanel habitToday">
          <div
            className="completionRing"
            style={{
              "--progress": (done / (progress.length || 1)) * 100 + "%",
            }}
          >
            <Target />
          </div>
          <div>
            <div className="eyebrow">Today</div>
            <strong>
              {done} of {progress.length}
            </strong>
            <small>
              {!progress.length
                ? "No habits scheduled"
                : done === progress.length
                  ? "All done for today"
                  : progress.length - done + " left to complete"}
            </small>
          </div>
        </section>
        <section className="habitPanel">
          <Flame />
          <div>
            <div className="eyebrow">Current best</div>
            <strong>
              {dayCount(
                Math.max(0, ...Array.from(runs.values(), (r) => r.current)),
              )}
            </strong>
            <small>Scheduled days in a row</small>
          </div>
        </section>
        <section className="habitPanel">
          <CalendarDays />
          <div>
            <div className="eyebrow">Last 7 days</div>
            <strong>
              {active.reduce(
                (n, h) =>
                  n +
                  days(add(date(today), -6), 7).filter(
                    (d) => statusOn(h, key(d)).done,
                  ).length,
                0,
              )}
            </strong>
            <small>Daily targets met</small>
          </div>
        </section>
      </div>
      <div className="habitLayout">
        <div>
          <section className="habitPanel habitBook">
            <header className="wrap">
              <h2>
                {archive
                  ? "Archive"
                  : selected === today
                    ? "Today’s routine"
                    : fmt(date(selected), {
                        weekday: "long",
                        month: "short",
                        day: "numeric",
                      })}
              </h2>
              {!archive && (
                <div className="line">
                  <Icon
                    icon={ChevronLeft}
                    label="Previous habit day"
                    onClick={() => setDay(key(add(date(selected), -1)))}
                  />
                  <button onClick={() => setDay(today)} className="outline">
                    Today
                  </button>
                  <Icon
                    icon={ChevronRight}
                    label="Next habit day"
                    disabled={selected >= today}
                    onClick={() => setDay(key(add(date(selected), 1)))}
                  />
                </div>
              )}
            </header>
            {visible.map((h) => {
              const stats = runs.get(h.id);
              return (
                <div
                  className="habitRecord"
                  key={h.id}
                  style={{ "--hc": h.color }}
                >
                  <div className="line">
                    <Emblem h={h} />
                    <div className="habitName">
                      <b>{h.name}</b>
                      <small>
                        {archive
                          ? "Archived"
                          : stats.current +
                            " day streak · Best " +
                            stats.longest}
                      </small>
                    </div>
                    {archive ? (
                      <>
                        <Icon
                          icon={ArchiveRestore}
                          label={"Restore " + h.name}
                          onClick={() => {
                            save(archiveHabit(h, today));
                            show(false);
                          }}
                        />
                        <Icon
                          icon={Trash2}
                          label={"Delete " + h.name}
                          onClick={() => remove(h)}
                        />
                      </>
                    ) : (
                      <>
                        <Counter {...{ h, day: selected, today, save }} />
                        <Icon
                          icon={Pencil}
                          label={"Edit " + h.name}
                          onClick={() => edit(h)}
                        />
                      </>
                    )}
                  </div>
                  {!archive && (
                    <div className="habitWeek">
                      {week.map((d) => {
                        const day = key(d),
                          s = statusOn(h, day);
                        return (
                          <button
                            className={
                              (s.done
                                ? "filled "
                                : s.count && s.due
                                  ? "partial "
                                  : "") + (day === selected ? "picked" : "")
                            }
                            key={day}
                            title={
                              day +
                              (s.due
                                ? " · " + s.count + "/" + s.goal
                                : " · Rest day")
                            }
                            aria-label={h.name + " on " + day}
                            disabled={day > today}
                            onClick={() => setDay(day)}
                          >
                            <span>{weekdayNames[(d.getDay() + 6) % 7]}</span>
                            {s.done ? <Check /> : s.due ? d.getDate() : "–"}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
            {!visible.length && (
              <div className="habitEmpty">
                <Sprout />
                <h3>
                  {archive ? "No archived habits" : "Pick a starting point"}
                </h3>
                <p>
                  {archive
                    ? "Archived routines retain their history."
                    : "Choose a starter below and adjust the days or goal before saving."}
                </p>
              </div>
            )}
            {!archive && (
              <details className="starterDetails" open={!visible.length}>
                <summary>Starter habits</summary>
                <div className="habitStarters">
                  {shortcuts.map(([name, symbol, color, goal]) => {
                    const h = {
                      ...newHabit(today),
                      name,
                      symbol,
                      color: habitColors[color],
                      rules: [{ from: today, days: weekPattern, goal }],
                    };
                    return (
                      <button
                        key={name}
                        className="outline"
                        onClick={() => edit(h)}
                      >
                        <Emblem h={h} />
                        {name}
                        <Plus />
                      </button>
                    );
                  })}
                </div>
              </details>
            )}
          </section>
          <p className="habitHint">
            Select a date to record a missed check-in. Rest days keep your
            streak intact. Habits are part of your regular profile.
          </p>
        </div>
        <CalendarMap
          {...{ habits: list, chosen, select, selected, today }}
          setDay={(d) => {
            setDay(d);
            show(false);
          }}
        />
      </div>
      {item && (
        <HabitForm
          item={item}
          existing={list.some((h) => h.id === item.id)}
          {...{ save, remove, today }}
          close={() => edit(null)}
        />
      )}
    </div>
  );
}
