import React, { useState, useEffect } from "react";
import {
  Plus,
  Check,
  Flag,
  Trash2,
  CalendarDays,
  Timer,
  Pause,
  Play,
  Square,
  CheckCheck,
  List,
  Columns3,
  Repeat2,
  Clock3,
  Search,
  X,
  GripVertical,
  ArrowRight,
  CalendarClock,
} from "lucide-react";
import { Modal, Icon, Select } from "./ui";
import { key, date, clock, time, minutes, days, add, fmt } from "./model";
import { suggest, overlap, durationText } from "./planning";
import {
  freshTask,
  stages,
  importance,
  cadences,
  filterTasks,
  dueLabel,
  late,
  finished,
  taskPatch,
  removeTasks,
  projectColor,
  blockFor,
  setTimer,
  secondsLeft,
  toggleTimer,
  timerLabel,
} from "./work";
const projects = (tasks) =>
  [...new Set(tasks.map((t) => t.project || "Inbox"))].sort();
export function TaskEditor({ data, task, update, close, today }) {
  const old = data.events.find((e) => e.taskId === task.id);
  const [t, set] = useState(task),
    [step, write] = useState(""),
    [block, plan] = useState(old || null);
  const existing = data.tasks?.some((v) => v.id === task.id);
  const patch = (v) => set({ ...t, ...v });
  const field = (k) => ({
    value: t[k],
    onChange: (e) => patch({ [k]: e.target.value }),
  });
  const estimate = Number(t.estimate);
  const other = data.events.filter((e) => e !== old);
  const slots =
    estimate > 0
      ? suggest(other, date(today), estimate, new Date(), true).slice(0, 3)
      : [];
  function book(day, start) {
    plan({
      ...blockFor({ ...t, estimate }, day, start),
      ...old,
      date: day,
      start,
      end: start + estimate,
      allDay: false,
    });
  }
  function submit(e) {
    e.preventDefault();
    const changed = {
      ...t,
      title: t.title.trim(),
      project: t.project.trim(),
      estimate,
      steps: step.trim()
        ? [...t.steps, { title: step.trim(), done: false }]
        : t.steps,
    };
    if (!changed.title) return;
    const next = taskPatch(data, changed, today);
    if (block !== old && (block || old)) {
      next.events = other.slice();
      if (block)
        next.events.push({
          ...block,
          title: old && old.title !== task.title ? old.title : changed.title,
          end: block.start + estimate,
        });
    }
    if (update(next)) close();
  }
  function addStep() {
    if (step.trim()) {
      patch({ steps: [...t.steps, { title: step.trim(), done: false }] });
      write("");
    }
  }
  return (
    <Modal title={existing ? "Edit task" : "New task"} close={close}>
      <form className="taskForm" onSubmit={submit}>
        <label>
          Task name
          <input
            required
            maxLength="180"
            placeholder="What needs doing?"
            {...field("title")}
          />
        </label>
        <div className="pair">
          <label>
            Project
            <input
              aria-label="Project"
              list="projects"
              placeholder="Inbox"
              maxLength="48"
              {...field("project")}
            />
            <datalist id="projects">
              {[
                ...new Set([
                  ...projects(data.tasks || []),
                  ...(data.projects || [])
                    .filter((p) => !p.archived)
                    .map((p) => p.name),
                ]),
              ].map((p) => (
                <option key={p}>{p}</option>
              ))}
            </datalist>
          </label>
          <label>
            Due date
            <input type="date" {...field("due")} />
          </label>
        </div>
        <div className="workFields">
          {[
            ["Status", "status", stages],
            ["Priority", "priority", importance],
            ["Repeat", "repeat", cadences],
          ].map(([label, k, options]) => (
            <label key={k}>
              {label}
              <Select
                aria-label={label}
                options={options}
                {...field(k)}
                disabled={k === "repeat" && t.spawned}
              />
            </label>
          ))}
          <label>
            Minutes
            <input
              type="number"
              required
              min="1"
              max="720"
              {...field("estimate")}
            />
          </label>
        </div>
        <div className="workBox">
          <header>
            <h3>Checklist</h3>
            <small>
              {t.steps.filter((s) => s.done).length} / {t.steps.length}
            </small>
          </header>
          {t.steps.map((s, i) => (
            <div className="line" key={i}>
              <input
                type="checkbox"
                checked={s.done}
                aria-label={s.title}
                onChange={() =>
                  patch({
                    steps: t.steps.map((v) =>
                      v === s ? { ...v, done: !v.done } : v,
                    ),
                  })
                }
              />
              <input
                aria-label={"Step " + (i + 1)}
                required
                value={s.title}
                onChange={(e) =>
                  patch({
                    steps: t.steps.map((v) =>
                      v === s ? { ...v, title: e.target.value } : v,
                    ),
                  })
                }
              />
              <Icon
                icon={X}
                label="Remove step"
                onClick={() => patch({ steps: t.steps.filter((v) => v !== s) })}
              />
            </div>
          ))}
          <div className="line">
            <input
              aria-label="New step"
              placeholder="Add a step and press Enter"
              value={step}
              onChange={(e) => write(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addStep();
                }
              }}
            />
            <Icon label="Add step" icon={Plus} onClick={addStep} />
          </div>
        </div>
        <label>
          Notes
          <textarea
            rows={2}
            {...field("notes")}
            placeholder="Links, context or reminders"
          />
        </label>
        <div className="workBox">
          <header>
            <h3 className="line">
              <CalendarClock />
              Calendar block
            </h3>
            <button
              type="button"
              className="outline"
              onClick={() => (block ? plan(null) : book(t.due || today, 540))}
            >
              {block ? "Remove block" : "Set time"}
            </button>
          </header>
          {block && (
            <>
              <div className="pair">
                <label>
                  Block date
                  <input
                    required
                    type="date"
                    value={block.date}
                    onChange={(e) => book(e.target.value, block.start)}
                  />
                </label>
                <label>
                  Start time
                  <input
                    required
                    type="time"
                    value={time(block.start)}
                    onChange={(e) =>
                      e.target.value &&
                      book(block.date, minutes(e.target.value))
                    }
                  />
                </label>
              </div>
              <small>
                {block === old
                  ? "Scheduled for " +
                    durationText(block.end - block.start) +
                    " · Change the start or pick a slot to resize."
                  : "Blocks " +
                    durationText(estimate) +
                    " on your calendar."}{" "}
                {overlap(other, {
                  ...block,
                  end: block === old ? block.end : block.start + estimate,
                }).length > 0 && "Overlaps another event."}
              </small>
            </>
          )}
          {slots.length > 0 && !finished(t) && (
            <div className="line wrap">
              <small>Free slots</small>
              {slots.map((s) => (
                <button
                  className="slotPick"
                  type="button"
                  key={key(s.day) + s.start}
                  onClick={() => book(key(s.day), s.start)}
                >
                  {dueLabel(key(s.day), today)} · {clock(s.start)}
                </button>
              ))}
            </div>
          )}
        </div>
        <footer>
          {existing && (
            <Icon
              label="Delete task"
              icon={Trash2}
              onClick={() => {
                if (
                  confirm(
                    "Delete this task and any linked calendar block or active timer?",
                  ) &&
                  update(removeTasks(data, [task.id]))
                )
                  close();
              }}
            />
          )}
          <div className="spacer" />
          <button type="button" onClick={close}>
            Cancel
          </button>
          <button disabled={!t.title.trim()} className="primary">
            Save task
          </button>
        </footer>
      </form>
    </Modal>
  );
}
export function FocusDialog({ data, initial, close, update }) {
  const [taskId, link] = useState(initial),
    [length, set] = useState(25);
  return (
    <Modal title="Start focus session" close={close}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (
            data.focus &&
            !confirm(
              "Replace the current timer and discard its unfinished interval?",
            )
          )
            return;
          if (update({ focus: setTimer(taskId, +length, Date.now()) })) close();
        }}
      >
        <label>
          Focus on
          <select value={taskId} onChange={(e) => link(e.target.value)}>
            <option value="">Open session</option>
            {data.tasks
              ?.filter((t) => !finished(t))
              .map((t) => (
                <option value={t.id} key={t.id}>
                  {t.title}
                </option>
              ))}
          </select>
        </label>
        <div className="line">
          {[15, 25, 45, 60].map((n) => (
            <button
              key={n}
              type="button"
              className={+length === n ? "active" : "outline"}
              onClick={() => set(n)}
            >
              {n} min
            </button>
          ))}
        </div>
        <label>
          Duration in minutes
          <input
            type="number"
            min="1"
            max="180"
            required
            value={length}
            onChange={(e) => set(e.target.value)}
          />
        </label>
        <small>
          The timer continues while you work in other sections. Only finished
          sessions count toward your daily total.
        </small>
        <button className="primary">
          <Play />
          Start timer
        </button>
      </form>
    </Modal>
  );
}
export function TimerBar({ data, update }) {
  const [now, tick] = useState(Date.now());
  useEffect(() => {
    const timer = setInterval(() => tick(Date.now()), 500);
    return () => clearInterval(timer);
  }, []);
  const t = data.focus;
  return (
    <div className="timerBar">
      <small>
        {t.cycle?.break
          ? "Break · Round " + t.cycle.round
          : data.tasks?.find((x) => x.id === t.taskId)?.title ||
            "Focus session"}
      </small>
      <div className="line">
        <b>{timerLabel(secondsLeft(t, now))}</b>
        <Icon
          icon={t.ends ? Pause : Play}
          label={t.ends ? "Pause timer" : "Resume timer"}
          onClick={() => update({ focus: toggleTimer(t, Date.now()) })}
        />
        <Icon
          icon={Square}
          label="Stop timer"
          onClick={() => {
            if (confirm("End this session without logging minutes?"))
              update({ focus: null });
          }}
        />
      </div>
    </div>
  );
}
export function TaskRow({
  t,
  today,
  data,
  change,
  openTask,
  focus,
  compact,
  board,
  selected,
  pick,
}) {
  const done = finished(t),
    block = data.events.find((e) => e.taskId === t.id);
  const n = t.steps.filter((s) => s.done).length;
  return (
    <div
      className={
        "taskRow " + (done ? "isDone " : "") + (compact ? "compactTask" : "")
      }
      draggable={!!board}
      onDragStart={(e) =>
        e.dataTransfer.setData("application/unified-task", t.id)
      }
    >
      <div className="taskTop">
        {pick && (
          <input
            type="checkbox"
            aria-label={"Select " + t.title}
            checked={selected}
            onChange={() => pick(t.id)}
          />
        )}
        <button
          className="taskCheck"
          aria-label={(done ? "Reopen " : "Complete ") + t.title}
          onClick={() => change({ ...t, status: done ? "To do" : "Done" })}
        >
          {done && <Check />}
        </button>
        <button className="taskName" onClick={() => openTask(t)}>
          {t.title}
        </button>
        {board && <GripVertical />}
      </div>
      <div className="taskDetails">
        <span
          className="projectTag"
          style={{ "--tag": projectColor(t.project) }}
        >
          {t.project || "Inbox"}
        </span>
        {t.steps.length > 0 && (
          <span>
            <CheckCheck />
            {n}/{t.steps.length}
          </span>
        )}
        {!compact && (
          <span>
            <Clock3 />
            {durationText(t.estimate)}
          </span>
        )}
        {(!compact || late(t, today)) && (
          <span className={late(t, today) ? "behind" : ""}>
            <CalendarDays />
            {dueLabel(t.due, today)}
          </span>
        )}
        {t.repeat !== "Once" && <Repeat2 />}
        {block && (
          <span title="Calendar block">
            <CalendarClock />
            {dueLabel(block.date, today)}{" "}
            {block.allDay ? "All day" : clock(block.start)}
          </span>
        )}
        <Flag
          aria-label={t.priority + " priority"}
          className={"importance " + t.priority}
        />
        {!done && !data.focus && (
          <Icon
            label={"Focus on " + t.title}
            icon={Timer}
            onClick={() => focus(t.id)}
          />
        )}
      </div>
      {board && t.notes && <p className="taskExcerpt">{t.notes}</p>}
      {board && t.steps.length > 0 && (
        <div className="meter">
          <i style={{ width: (n / t.steps.length) * 100 + "%" }} />
        </div>
      )}
    </div>
  );
}
function TaskReport({ tasks, today, data }) {
  const history = days(add(date(today), -6), 7).map((d) => ({
    stamp: key(d),
    label: fmt(d, { weekday: "short" }),
    done: tasks.filter((t) => t.doneOn === key(d)).length,
    minutes: data.focusLog?.[key(d)] || 0,
  }));
  const total = history.reduce((s, d) => s + d.done, 0),
    highest = Math.max(1, ...history.map((d) => d.done));
  const work = history.reduce((s, d) => s + d.minutes, 0);
  const all = tasks.filter(
    (t) => t.due === today || late(t, today) || t.doneOn === today,
  );
  const completed = all.filter(finished).length;
  const open = all.filter((t) => !finished(t));
  const ratio = completed / (all.length || 1);
  return (
    <div className="taskReport">
      <div className="todayProgress">
        <div
          className="completionRing"
          style={{ "--progress": ratio * 100 + "%" }}
        >
          <strong>{Math.round(ratio * 100)}%</strong>
        </div>
        <div>
          <div className="eyebrow">Today</div>
          <b>
            {completed} of {all.length} done
          </b>
          <small>
            {durationText(open.reduce((n, t) => n + t.estimate, 0))} left ·{" "}
            {open.filter((t) => late(t, today)).length} overdue
          </small>
        </div>
      </div>
      <div className="reportWeek">
        <div>
          <div className="eyebrow">Last 7 days</div>
          <b>{total} completed</b>
          <small>{durationText(work)} focused</small>
        </div>
        <div className="barsWeek">
          {history.map((d) => (
            <div
              key={d.stamp}
              title={
                d.stamp +
                " · " +
                d.done +
                " completed · " +
                durationText(d.minutes) +
                " focused"
              }
            >
              <div>
                <i style={{ height: (d.done / highest) * 100 + "%" }} />
              </div>
              <small>{d.label.slice(0, 1)}</small>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
export function Tasks(props) {
  const { data, update, today, openTask, change, focus } = props,
    tasks = data.tasks || [];
  const board = !!data.prefs.board,
    layout = (board) => props.pref({ board });
  const [view, filter] = useState("All"),
    [query, search] = useState(""),
    [priority, rank] = useState(""),
    [project, group] = useState(""),
    [sort, order] = useState("Due date"),
    [quick, type] = useState(""),
    [target, hover] = useState("");
  const list = filterTasks(tasks, {
    today,
    view,
    query,
    priority,
    project,
    sort,
  });

  const draft = () => ({
    ...freshTask(view === "Unscheduled" ? "" : today, project),
    priority: priority || "Medium",
  });
  function reset() {
    filter("All");
    search("");
    rank("");
    group("");
  }
  function drop(e, status) {
    e.preventDefault();
    hover("");
    const t = tasks.find(
      (t) => t.id === e.dataTransfer.getData("application/unified-task"),
    );
    if (t && status !== t.status) change({ ...t, status });
  }
  const [selection, select] = useState(null);
  const marked = list.filter((t) => selection?.includes(t.id)).map((t) => t.id);
  const pick = (id) =>
    select(
      selection.includes(id)
        ? selection.filter((v) => v !== id)
        : [...selection, id],
    );
  function batch(e) {
    e.preventDefault();
    const { due, priority, project } = Object.fromEntries(
      new FormData(e.currentTarget),
    );
    if (!due && !priority && !project.trim()) return;
    const patch = {
      ...(due ? { due } : {}),
      ...(priority ? { priority } : {}),
      ...(project.trim() ? { project: project.trim() } : {}),
    };
    if (
      update({
        tasks: tasks.map((t) =>
          marked.includes(t.id) ? { ...t, ...patch, sample: false } : t,
        ),
      })
    )
      select(null);
  }
  const row = (t) => (
    <TaskRow
      key={t.id}
      {...props}
      t={t}
      board={board}
      selected={marked.includes(t.id)}
      pick={selection ? pick : null}
    />
  );
  const views = [
    "All",
    "Today",
    "Open",
    "Upcoming",
    "Overdue",
    "Unscheduled",
    "Done",
  ];
  return (
    <div className="content workPage">
      <header className="wrap">
        <div>
          <h1>Tasks</h1>
        </div>
        <div className="line wrap">
          <button className="outline" onClick={() => props.go("Week planner")}>
            <CalendarClock />
            Plan week
          </button>
          {!data.focus && (
            <button className="outline" onClick={() => focus("")}>
              <Timer />
              Focus
            </button>
          )}
          <button className="primary" onClick={() => openTask(draft())}>
            <Plus />
            New task
          </button>
        </div>
      </header>
      <TaskReport {...{ tasks, today, data }} />
      <div className="line wrap workTabs">
        {views.map((v) => (
          <button
            key={v}
            className={view === v ? "active" : ""}
            title={
              v === "Upcoming"
                ? "Next 7 days"
                : v === "Today"
                  ? "Due today, overdue or completed today"
                  : v
            }
            onClick={() => filter(v)}
          >
            {v} <small>{filterTasks(tasks, { view: v, today }).length}</small>
          </button>
        ))}
      </div>
      <form
        className="quickTask"
        onSubmit={(e) => {
          e.preventDefault();
          if (quick.trim() && change({ ...draft(), title: quick.trim() })) {
            type("");
            reset();
          }
        }}
      >
        <Plus />
        <input
          aria-label="Quick task"
          maxLength="180"
          placeholder={
            view === "Unscheduled"
              ? "Add a task without a date"
              : "Add a task for today…"
          }
          value={quick}
          onChange={(e) => type(e.target.value)}
        />
        <button disabled={!quick.trim()}>
          Add <ArrowRight />
        </button>
      </form>
      <div className="line wrap workFilters">
        <div className="finder">
          <Search />
          <input
            type="search"
            placeholder="Search tasks"
            aria-label="Search tasks"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
        </div>
        <select
          aria-label="Filter project"
          value={project}
          onChange={(e) => group(e.target.value)}
        >
          <option value="">All projects</option>
          {[...new Set([...projects(tasks), project])]
            .filter(Boolean)
            .map((p) => (
              <option key={p}>{p}</option>
            ))}
        </select>
        <select
          aria-label="Filter priority"
          value={priority}
          onChange={(e) => rank(e.target.value)}
        >
          <option value="">All priorities</option>
          {importance.map((p) => (
            <option key={p}>{p}</option>
          ))}
        </select>
        <Select
          aria-label="Sort tasks"
          options={["Due date", "Priority", "Estimate", "Newest"]}
          value={sort}
          onChange={(e) => order(e.target.value)}
        />
        <div className="spacer" />
        <button
          className={selection ? "active" : "outline"}
          onClick={() => select(selection ? null : [])}
        >
          {selection ? "Exit selection" : "Select"}
        </button>
        <div className="switcher">
          <Icon
            label="List view"
            icon={List}
            aria-pressed={!board}
            onClick={() => layout(false)}
          />
          <Icon
            label="Board view"
            icon={Columns3}
            aria-pressed={board}
            onClick={() => layout(true)}
          />
        </div>
      </div>
      {selection && (
        <form className="bulkTask" onSubmit={batch}>
          <header className="wrap">
            <b>{marked.length} selected</b>
            <button
              type="button"
              onClick={() =>
                select(
                  marked.length === list.length ? [] : list.map((t) => t.id),
                )
              }
            >
              {marked.length === list.length
                ? "Deselect all"
                : "Select visible"}
            </button>
            <div className="spacer" />
            <small>
              Only visible selections change. Calendar blocks stay at their
              booked times.
            </small>
          </header>
          <div className="line wrap">
            <label>
              New due date
              <input type="date" name="due" />
            </label>
            <label>
              New project
              <input name="project" maxLength="48" placeholder="Keep current" />
            </label>
            <label>
              New priority
              <select aria-label="New priority" name="priority">
                <option value="">Keep current</option>
                {importance.map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
            </label>
            <button type="submit" className="primary" disabled={!marked.length}>
              Apply changes
            </button>
            <Icon
              icon={Trash2}
              label="Delete selected tasks"
              disabled={!marked.length}
              onClick={() => {
                if (
                  confirm(
                    "Delete " +
                      marked.length +
                      " selected tasks and linked blocks or timers?",
                  ) &&
                  update(removeTasks(data, marked))
                )
                  select(null);
              }}
            />
          </div>
        </form>
      )}
      {board ? (
        <div className="taskBoard">
          {stages.map((status, i) => {
            const cards = list.filter((t) => t.status === status);
            return (
              <section
                key={status}
                className={target === status ? "over" : ""}
                onDragOver={(e) => {
                  if (
                    e.dataTransfer.types.includes("application/unified-task")
                  ) {
                    e.preventDefault();
                    hover(status);
                  }
                }}
                onDragLeave={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget)) hover("");
                }}
                onDrop={(e) => drop(e, status)}
              >
                <header>
                  <i
                    style={{
                      background: ["#8793b1", "var(--accent)", "#25a582"][i],
                    }}
                  />
                  <h3>{status}</h3>
                  <small>{cards.length}</small>
                  <div className="spacer" />
                  <Icon
                    icon={Plus}
                    label={"Add in " + status}
                    onClick={() => openTask({ ...draft(), status })}
                  />
                </header>
                {cards.map(row)}
                {!cards.length && <p>Drop a task here</p>}
              </section>
            );
          })}
        </div>
      ) : (
        <div className="taskList">{list.map(row)}</div>
      )}
      {!list.length && (
        <div className="line wrap">
          <p>
            {tasks.length ? "No matching tasks" : "Add a task to get started."}
          </p>
          {!!tasks.length && (
            <button className="outline" onClick={reset}>
              Clear filters
            </button>
          )}
        </div>
      )}
      {tasks.some((t) => t.sample) && (
        <div className="line wrap demoLine">
          Includes sample tasks
          <button
            onClick={() => {
              if (confirm("Remove untouched sample tasks and their timers?"))
                update(
                  removeTasks(
                    data,
                    tasks.filter((t) => t.sample).map((t) => t.id),
                  ),
                );
            }}
          >
            Clear sample tasks
          </button>
        </div>
      )}
    </div>
  );
}
