import React, { useState } from "react";
import {
  LayoutGrid,
  Rows3,
  FolderOpen,
  Pin,
  Plus,
  CalendarPlus,
  Archive,
  ArchiveRestore,
  Check,
  Flag,
  ArrowRight,
  Trash2,
  Pencil,
  Search,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Layers,
  ChevronLeft,
  Target,
} from "lucide-react";
import { Modal, Icon } from "./ui";
import { date, add, key, clock, fmt } from "./model";
import { freshTask } from "./work";
import { TaskRow, TimerBar } from "./tasks";
import { durationText } from "./planning";
import { projectRows, projectOrder, projectPatch, hues } from "./projects.js";
import { propose, verifyPlan, defaultWeek } from "./week";
const short = (s) =>
  fmt(date(s), { month: "short", day: "numeric", year: "numeric" });
function ProjectForm({ project, data, save, close }) {
  const [color, paint] = useState(
      project?.color || hues[(data.projects?.length || 0) % hues.length],
    ),
    [error, fail] = useState("");
  return (
    <Modal title={project ? "Edit project" : "New project"} close={close}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const form = new FormData(e.target);
          const name = form.get("name").trim();
          if (!name) return fail("Enter a project name.");
          if (name.toLowerCase() === "inbox" && project?.name !== "Inbox")
            return fail("Inbox is reserved for unassigned tasks.");
          save(
            {
              milestones: [],
              pinned: false,
              archived: false,
              ...project,
              name,
              color,
              goal: form.get("goal").trim(),
              target: form.get("target"),
            },
            project?.name ?? null,
            fail,
          );
        }}
      >
        <label>
          Project name
          <input
            name="name"
            required
            maxLength={48}
            readOnly={project?.name === "Inbox"}
            defaultValue={project?.name}
            placeholder="e.g. Studio launch"
          />
        </label>
        <label>
          Outcome
          <textarea
            rows={3}
            name="goal"
            maxLength={300}
            defaultValue={project?.goal}
            placeholder="What will be different when this is done?"
          />
        </label>
        <label>
          Target date
          <input type="date" name="target" defaultValue={project?.target} />
        </label>
        <div className="line wrap">
          <small>Color</small>
          {hues.map((c, i) => (
            <button
              key={c}
              type="button"
              className="projectSwatch"
              aria-pressed={color === c}
              aria-label={
                ["Violet", "Teal", "Blue", "Orange", "Rose", "Green"][i] +
                " project"
              }
              style={{ background: c }}
              onClick={() => paint(c)}
            >
              {c === color && <Check />}
            </button>
          ))}
        </div>
        {project && (
          <small>
            Changing the name also updates the project on its tasks.
          </small>
        )}
        {error && <strong role="alert">{error}</strong>}
        <footer>
          <button className="primary">Save project</button>
        </footer>
      </form>
    </Modal>
  );
}
function Milestone({ m, today, save, close }) {
  return (
    <Modal title={m ? "Edit milestone" : "New milestone"} close={close}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const form = new FormData(e.target);
          const title = form.get("title").trim();
          if (title)
            save({
              id: m?.id || crypto.randomUUID(),
              done: m?.done || false,
              date: form.get("date"),
              title,
            });
        }}
      >
        <label>
          Milestone name
          <input
            required
            name="title"
            pattern=".*\S.*"
            maxLength={120}
            defaultValue={m?.title}
          />
        </label>
        <label>
          Milestone date
          <input
            name="date"
            required
            type="date"
            defaultValue={m?.date || today}
          />
        </label>
        <footer>
          <button className="primary">Save milestone</button>
        </footer>
      </form>
    </Modal>
  );
}
function Booking({ props, info, p, close }) {
  const { today, now, data, book } = props;
  const [from, start] = useState(today),
    [skip, exclude] = useState([]),
    [error, fail] = useState("");
  const rules = data.weekRules || defaultWeek;
  const selected = info.unplanned.filter((t) => !skip.includes(t.id));
  const { blocks, unplaced } = from
    ? propose(data.events, selected, from, rules, now)
    : { blocks: [], unplaced: [] };
  return (
    <Modal title="Schedule project" close={close}>
      <div className="projectBooking">
        <h3>{p.name}</h3>
        <label>
          Seven days from
          <input
            type="date"
            min={today}
            value={from}
            onChange={(e) => start(e.target.value)}
          />
        </label>
        <small>
          Using Week planner hours of {clock(rules.start)} –{" "}
          {clock(rules.end % 1440)} with a {rules.buffer}m gap. Existing blocks
          stay in place.
        </small>
        {info.unplanned.map((t) => {
          const b = blocks.find((b) => b.taskId === t.id);
          return (
            <label className="projectChoice" key={t.id}>
              <input
                type="checkbox"
                checked={!skip.includes(t.id)}
                onChange={(e) =>
                  exclude(
                    e.target.checked
                      ? skip.filter((id) => id !== t.id)
                      : [...skip, t.id],
                  )
                }
              />
              <span>
                {t.title}
                <small>
                  {b
                    ? short(b.date) +
                      " · " +
                      clock(b.start) +
                      " – " +
                      clock(b.end % 1440) +
                      (t.due && b.date > t.due ? " · After deadline" : "") +
                      (p.target && b.date > p.target
                        ? " · After project target"
                        : "")
                    : "Unscheduled"}
                </small>
              </span>
            </label>
          );
        })}
        {unplaced.length > 0 && (
          <small>{unplaced.length} could not fit in this window.</small>
        )}
        {error && <strong role="alert">{error}</strong>}
        <button
          disabled={!blocks.length || from < today}
          className="primary"
          onClick={() => {
            if (!verifyPlan(data, blocks, from, rules, new Date()))
              return fail("Availability changed. Check the proposed times.");
            book(blocks, rules);
          }}
        >
          Book {blocks.length} {blocks.length === 1 ? "block" : "blocks"}
        </button>
      </div>
    </Modal>
  );
}
export function Projects(props) {
  const { data, openTask, update, today, target, calendar } = props;
  const [active, select] = useState(target?.name || ""),
    [archive, showArchive] = useState(
      !!data.projects?.find((p) => p.name === target?.name)?.archived,
    ),
    [modal, open] = useState(""),
    [query, search] = useState(""),
    [filter, show] = useState("All"),
    [mark, edit] = useState(null);
  const [sort, order] = useState("Name"),
    [compact, layout] = useState(false);
  const records = React.useMemo(() => projectRows(data, today), [data, today]);
  const { p, q: info } = records.find((row) => row.p.name === active) || {};
  const visible = records
    .filter(
      ({ p: v }) =>
        v.archived === archive &&
        (v.name + " " + v.goal)
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
    )
    .sort((a, b) => projectOrder(a, b, sort));
  function close() {
    open("");
    edit(null);
  }
  function enter(v) {
    select(v?.name || "");
    show("All");
    document.querySelector("main")?.scrollTo(0, 0);
  }
  function save(next, old, fail) {
    try {
      if (update(projectPatch(data, next, old))) {
        enter(next);
        showArchive(next.archived);
        search("");
        close();
      }
    } catch (e) {
      fail(e.message);
    }
  }
  function patch(fields) {
    if (!update(projectPatch(data, { ...p, ...fields }))) return false;
    close();
    return true;
  }
  function milestone(m) {
    patch({
      milestones: [...p.milestones.filter((other) => other.id !== m.id), m],
    });
  }
  const openCount = records.filter((v) => !v.p.archived).length;
  const tasks =
    p &&
    (filter === "All"
      ? info.tasks
      : filter === "Open"
        ? info.open
        : filter === "Unscheduled"
          ? info.unplanned
          : filter === "Overdue"
            ? info.late
            : info.tasks.filter((t) => t.status === "Done"));
  return (
    <section
      className="content atlas"
      style={{ "--project": p?.color || "var(--accent)" }}
    >
      <header className="line wrap atlasHeader">
        <div>
          {p ? (
            <button className="atlasBack" onClick={() => enter(null)}>
              <ChevronLeft />
              All projects
            </button>
          ) : (
            <>
              <h1>Projects</h1>
              <small>
                {openCount} active · {records.length - openCount} archived
              </small>
            </>
          )}
        </div>
        <div className="spacer" />
        {p ? (
          <>
            <Icon
              icon={Pin}
              aria-pressed={p.pinned}
              label={p.pinned ? "Unpin project" : "Pin project"}
              onClick={() => patch({ pinned: !p.pinned })}
            />
            <Icon
              icon={p.archived ? ArchiveRestore : Archive}
              label={p.archived ? "Restore project" : "Archive project"}
              onClick={() => {
                if (
                  p.archived ||
                  confirm(
                    "Move this project to Archived? Tasks, calendar events and reminders stay active.",
                  )
                ) {
                  if (!patch({ archived: !p.archived })) return;
                  showArchive(!p.archived);
                  enter(null);
                }
              }}
            />
            <button className="outline" onClick={() => open("project")}>
              <Pencil />
              Edit project
            </button>
            <button
              className="primary"
              onClick={() =>
                openTask(freshTask(today, p.name === "Inbox" ? "" : p.name))
              }
            >
              <Plus />
              New task
            </button>
          </>
        ) : (
          <>
            <button className="primary" onClick={() => open("project")}>
              <Plus />
              New project
            </button>
          </>
        )}
      </header>
      {data.focus && <TimerBar {...props} />}
      {!p ? (
        <>
          <div className="line wrap atlasTools">
            <div className="atlasTabs">
              {["Active", "Archived"].map((s, i) => (
                <button
                  key={s}
                  aria-pressed={archive === !!i}
                  onClick={() => showArchive(!!i)}
                >
                  {s}
                </button>
              ))}
            </div>
            <div className="spacer" />
            <select
              aria-label="Sort projects"
              value={sort}
              onChange={(e) => order(e.target.value)}
            >
              {[
                "Name",
                "Target date",
                "Progress",
                "Remaining time",
                "Most overdue",
              ].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
            <Icon
              label={compact ? "Project cards" : "Project list"}
              icon={compact ? LayoutGrid : Rows3}
              onClick={() => layout(!compact)}
            />
            <label className="searchBox">
              <Search />
              <input
                aria-label="Find project"
                placeholder="Find a project"
                value={query}
                onChange={(e) => search(e.target.value)}
              />
            </label>
          </div>
          <div className={compact ? "projectGrid projectList" : "projectGrid"}>
            {visible.map(({ p: v, q }) => {
              const next = q.milestones.find((m) => !m.done);
              return (
                <button
                  className="projectCard"
                  key={v.name}
                  aria-label={"Open project " + v.name}
                  aria-description={
                    q.done +
                    " of " +
                    q.tasks.length +
                    " complete, " +
                    q.late.length +
                    " overdue"
                  }
                  onClick={() => enter(v)}
                  style={{ "--project": v.color }}
                >
                  <div className="line">
                    <span className="folderTile">
                      <FolderOpen />
                    </span>
                    <div className="spacer" />
                    {v.pinned && <Pin />}
                    {!!q.late.length && (
                      <small className="lateBadge">
                        {q.late.length} overdue
                      </small>
                    )}
                    <ArrowRight />
                  </div>
                  <h2>{v.name}</h2>
                  <p>{v.goal || q.open[0]?.title || "No open tasks"}</p>
                  <div className="line">
                    <small>
                      {q.done} of {q.tasks.length} tasks
                    </small>
                    <div className="spacer" />
                    <b>{q.percent}%</b>
                  </div>
                  <div className="projectTrack">
                    <span style={{ width: q.percent + "%" }} />
                  </div>
                  <div className="line wrap">
                    <small>
                      <Clock3 />
                      {durationText(q.remaining)} left
                    </small>
                    <div className="spacer" />
                    {(next || v.target) && (
                      <small>
                        <Flag />
                        {short(next?.date || v.target)}
                      </small>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
          {visible.length > 0 && !archive && (
            <Horizon items={visible} props={props} enter={enter} />
          )}
          {!visible.length && (
            <article className="atlasBlank">
              <Layers />
              <h3>
                {query
                  ? "No matching projects"
                  : archive
                    ? "No archived projects"
                    : "Create your first project"}
              </h3>
              <p>
                {archive
                  ? "Archived projects keep their tasks and milestones."
                  : "Tasks with a project name appear here automatically."}
              </p>
            </article>
          )}
        </>
      ) : (
        <>
          <div className="projectHero">
            <div>
              <small>
                <FolderOpen />
                {p.archived ? "Archived project" : "Project overview"}
              </small>
              <h1>{p.name}</h1>
              {p.goal && <p>{p.goal}</p>}
              <div className="line wrap">
                <span>
                  <CheckCircle2 />
                  {info.done} of {info.tasks.length} complete
                </span>
                <span>
                  <Clock3 />
                  {durationText(info.remaining)} left
                </span>
                {p.target && (
                  <span>
                    <Target />
                    {short(p.target)}
                  </span>
                )}
              </div>
            </div>
            <div
              className="projectRing"
              style={{ "--angle": info.percent * 3.6 + "deg" }}
            >
              <b>{info.percent}%</b>
            </div>
          </div>
          <div className="atlasColumns">
            <article className="atlasPanel">
              <div className="line wrap">
                <h2>Tasks</h2>
                <div className="spacer" />
                <button
                  className="outline"
                  disabled={!info.unplanned.length}
                  onClick={() => open("book")}
                >
                  <CalendarPlus />
                  Schedule project
                </button>
              </div>
              <div className="atlasTabs">
                {["All", "Open", "Unscheduled", "Overdue", "Done"].map((f) => (
                  <button
                    key={f}
                    aria-pressed={filter === f}
                    onClick={() => show(f)}
                  >
                    {f}
                  </button>
                ))}
              </div>
              {tasks.map((t) => (
                <TaskRow key={t.id} t={t} {...props} />
              ))}
              {!tasks.length && (
                <p>
                  {info.tasks.length
                    ? "No tasks match this filter."
                    : "Add a task to start planning this project."}
                </p>
              )}
            </article>
            <div className="atlasStack">
              <article className="atlasPanel">
                <div className="line">
                  <h2>Milestones</h2>
                  <div className="spacer" />
                  <Icon
                    icon={Plus}
                    label="New milestone"
                    onClick={() => open("milestone")}
                  />
                </div>
                {!info.milestones.length && (
                  <button className="outline" onClick={() => open("milestone")}>
                    <Flag />
                    Add milestone
                  </button>
                )}
                {info.milestones.map((m) => (
                  <div className="atlasRow" key={m.id}>
                    <input
                      type="checkbox"
                      aria-label={"Milestone " + m.title}
                      checked={m.done}
                      onChange={() => milestone({ ...m, done: !m.done })}
                    />
                    <button
                      className="markEdit"
                      onClick={() => {
                        edit(m);
                        open("milestone");
                      }}
                    >
                      <span
                        style={{
                          textDecoration: m.done ? "line-through" : "none",
                        }}
                      >
                        {m.title}
                      </span>
                      <small>
                        {short(m.date)}
                        {!m.done && m.date < today ? " · Overdue" : ""}
                      </small>
                    </button>
                    <Icon
                      icon={Trash2}
                      label={"Delete milestone " + m.title}
                      onClick={() => {
                        if (confirm("Remove this milestone?"))
                          patch({
                            milestones: p.milestones.filter(
                              (x) => x.id !== m.id,
                            ),
                          });
                      }}
                    />
                  </div>
                ))}
              </article>
              <article className="atlasPanel">
                <h2>Upcoming blocks</h2>
                {info.open
                  .map((t) => info.linked.get(t.id))
                  .filter((e) => e && e.date >= today)
                  .sort(
                    (a, b) => a.date.localeCompare(b.date) || a.start - b.start,
                  )
                  .map((e) => (
                    <button
                      key={e.id}
                      className="atlasRow"
                      onClick={() => calendar(date(e.date))}
                    >
                      <CalendarDays />
                      <span>
                        {e.title}
                        <small>
                          {short(e.date)} ·{" "}
                          {e.allDay ? "All day" : clock(e.start)}
                        </small>
                      </span>
                    </button>
                  ))}
                {!info.open.some(
                  (t) => info.linked.get(t.id)?.date >= today,
                ) && <small>No upcoming blocks for open tasks.</small>}
              </article>
            </div>
          </div>
        </>
      )}
      {modal === "project" && (
        <ProjectForm project={p} {...{ data, save, close }} />
      )}
      {modal === "milestone" && (
        <Milestone m={mark} save={milestone} {...{ today, close }} />
      )}
      {modal === "book" && <Booking {...{ props, p, info, close }} />}
    </section>
  );
}
function Horizon({ items, props, enter }) {
  const { today, calendar, openTask } = props;
  const [offset, shift] = useState(0),
    [selected, choose] = useState(null);
  const first = add(date(today), 7 * offset);
  const range = Array.from({ length: 14 }, (_, i) => key(add(first, i)));
  const rows = items.map(({ p, q }) => {
    const { open, milestones, linked } = q;
    const entries = [
      ...open
        .filter((t) => t.due)
        .map((t) => ({
          label: t.title,
          kind: "Task due",
          date: t.due,
          run: () => openTask(t),
        })),
      ...open
        .filter((t) => linked.has(t.id))
        .map((t) => {
          const b = linked.get(t.id);
          return {
            label: t.title,
            kind: b.allDay ? "All day" : clock(b.start),
            date: b.date,
            run: () => calendar(date(b.date)),
          };
        }),
      ...milestones
        .filter((m) => !m.done)
        .map((m) => ({
          label: m.title,
          kind: "Milestone",
          date: m.date,
          run: () => enter(p),
        })),
    ];
    if (p.target)
      entries.push({
        date: p.target,
        label: p.name,
        kind: "Project target",
        run: () => enter(p),
      });
    return { p, entries };
  });
  const active = rows.find((r) => r.p.name === selected?.name);
  const list = active?.entries.filter((e) => e.date === selected.day) || [];
  return (
    <article className="atlasPanel horizon">
      <div className="line wrap">
        <div>
          <h2>Project timeline</h2>
          <small>Open tasks, calendar blocks and targets</small>
        </div>
        <div className="spacer" />
        <button className="outline" onClick={() => shift(0)} disabled={!offset}>
          Today
        </button>
        <Icon
          icon={ChevronLeft}
          label="Earlier timeline"
          onClick={() => shift(offset - 1)}
        />
        <b>
          {fmt(first, { month: "short", day: "numeric" })} –{" "}
          {short(range.at(-1))}
        </b>
        <Icon
          icon={ArrowRight}
          label="Later timeline"
          onClick={() => shift(offset + 1)}
        />
      </div>
      <div className="horizonScroll">
        <div className="horizonGrid">
          <small>Project</small>
          {range.map((day) => (
            <button
              key={day}
              aria-label={"Calendar " + day}
              aria-current={day === today ? "date" : undefined}
              onClick={() => calendar(date(day))}
            >
              <small>{fmt(date(day), { weekday: "short" })}</small>
              {+day.slice(-2)}
            </button>
          ))}
          {rows.map(({ p, entries }) => (
            <React.Fragment key={p.name}>
              <button className="rowName" onClick={() => enter(p)}>
                <i style={{ background: p.color }} />
                <span>{p.name}</span>
              </button>
              {range.map((day) => {
                const hits = entries.filter((e) => e.date === day);
                return (
                  <button
                    className="timelineCell"
                    style={{ "--project": p.color }}
                    key={day}
                    aria-label={
                      p.name + " on " + day + ", " + hits.length + " items"
                    }
                    disabled={!hits.length}
                    title={hits.map((e) => e.kind + " · " + e.label).join("\n")}
                    onClick={() => choose({ day, name: p.name })}
                  >
                    {hits.length > 0 ? (
                      <span>
                        {hits.some(
                          (e) =>
                            e.kind === "Milestone" ||
                            e.kind === "Project target",
                        ) && <Flag />}
                        {hits.length}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </React.Fragment>
          ))}
        </div>
      </div>
      {selected && active && (
        <Modal title={short(selected.day)} close={() => choose(null)}>
          <div className="projectBooking">
            <h3>{active.p.name}</h3>
            {list.map((item, i) => (
              <button
                className="atlasRow"
                key={i}
                onClick={() => {
                  choose(null);
                  item.run();
                }}
              >
                <span>
                  {item.label}
                  <small>{item.kind}</small>
                </span>
                <ArrowRight />
              </button>
            ))}
          </div>
        </Modal>
      )}
    </article>
  );
}
