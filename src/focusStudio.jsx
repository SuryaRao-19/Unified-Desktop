import React, { useState, useEffect } from "react";
import {
  Timer,
  Plus,
  ArrowUp,
  ArrowDown,
  Pause,
  Play,
  Square,
  SkipForward,
  Sunset,
  Maximize2,
  Minimize2,
  Target,
  Trash2,
  CheckCircle2,
  ListPlus,
  ArrowUpRight,
  X,
  ChevronLeft,
  ChevronRight,
  Download,
  NotebookPen,
} from "lucide-react";
import { Scene } from "./harbor";
import { Icon, Modal } from "./ui";
import { date, add, key, days, fmt } from "./model";
import { durationText } from "./planning";
import {
  taskOrder,
  freshTask,
  setTimer,
  toggleTimer,
  secondsLeft,
  timerLabel,
} from "./work";
import {
  presets,
  defaultStudio,
  nextPhase,
  availableQueue,
  moveInQueue,
  summarizeRecords,
} from "./routines";
import "./focusStudio.css";

const scenes = ["Dunes", "Terraces", "Valley", "Harbor", "Lake", "Quiet"];
const short = (d) => fmt(date(d), { month: "short", day: "numeric" });
const describe = (r) =>
  r.rounds === 1
    ? r.work + " min"
    : r.rounds + " × " + r.work + " min · " + r.rest + " min breaks";
function RoutineEditor({ settings, save, close, initial }) {
  const [error, fail] = useState("");
  return (
    <Modal title="Create routine" close={close}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.target);
          const name = f.get("name").trim();
          if (
            !name ||
            [...presets, ...settings.routines].some(
              (r) => r.name.toLowerCase() === name.toLowerCase(),
            )
          )
            return fail("Choose a unique name.");
          const routine = {
            name,
            work: Number(f.get("work")),
            rounds: Number(f.get("rounds")),
            rest: Number(f.get("rest")),
          };
          if (save({ routines: [...settings.routines, routine] })) close(name);
        }}
      >
        <label>
          Routine name
          <input
            required
            name="name"
            maxLength={40}
            placeholder="e.g. Evening revision"
          />
        </label>
        <div className="pair">
          <label>
            Work minutes
            <input
              name="work"
              type="number"
              min={1}
              max={180}
              required
              defaultValue={initial.work}
            />
          </label>
          <label>
            Break minutes
            <input
              name="rest"
              type="number"
              min={1}
              max={60}
              required
              defaultValue={initial.rest}
            />
          </label>
        </div>
        <label>
          Rounds
          <input
            type="number"
            name="rounds"
            min={1}
            max={12}
            required
            defaultValue={initial.rounds}
          />
        </label>
        <small>
          Breaks go between work rounds. Each next interval waits for you to
          start it. Only completed work adds minutes to your daily total.
        </small>
        {error && <strong role="alert">{error}</strong>}
        <footer>
          <button className="primary">Save routine</button>
        </footer>
      </form>
    </Modal>
  );
}
function QueuePicker({ queue, tasks, commit, close }) {
  const [q, type] = useState(""),
    [ids, pick] = useState([]);
  const list = tasks.filter(
    (t) =>
      !queue.includes(t.id) &&
      (t.title + " " + t.project)
        .toLowerCase()
        .includes(q.trim().toLowerCase()),
  );
  return (
    <Modal title="Add to focus queue" close={close}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const current = ids.filter(
            (id) => !queue.includes(id) && tasks.some((t) => t.id === id),
          );
          if (current.length && commit([...queue, ...current])) close();
        }}
      >
        <input
          aria-label="Find a task"
          placeholder="Search by task or project"
          value={q}
          onChange={(e) => type(e.target.value)}
        />
        <div className="noteChoices">
          {list.map((t) => (
            <label key={t.id} className="projectChoice">
              <input
                type="checkbox"
                aria-label={"Queue " + t.title}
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
                  {t.project || "Inbox"} · {durationText(t.estimate)}
                  {t.due ? " · " + short(t.due) : ""}
                </small>
              </span>
            </label>
          ))}
          {!list.length && <small>No matching open tasks left to add.</small>}
        </div>
        <footer>
          <button className="primary" disabled={!ids.length}>
            Add selected ({ids.length})
          </button>
        </footer>
      </form>
    </Modal>
  );
}
function Dial({ timer, routine }) {
  const [now, tick] = useState(Date.now());
  useEffect(() => {
    if (!timer?.ends) return;
    tick(Date.now());
    const id = setInterval(() => tick(Date.now()), 250);
    return () => clearInterval(id);
  }, [timer?.ends]);
  const total = (timer?.minutes || routine.work) * 60;
  const seconds = timer ? secondsLeft(timer, now) : total;
  const round = timer?.cycle?.round || 1;
  const count = timer ? timer.cycle?.rounds || 1 : routine.rounds;
  return (
    <div className="studioDial">
      <svg viewBox="0 0 230 230" aria-hidden="true">
        <circle
          cx="115"
          cy="115"
          r="105"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          opacity=".22"
        />
        <circle
          cx="115"
          cy="115"
          r="105"
          fill="none"
          stroke="currentColor"
          strokeWidth="4"
          pathLength="100"
          strokeDasharray="100"
          strokeDashoffset={100 - (100 * seconds) / total}
          strokeLinecap="round"
          transform="rotate(-90 115 115)"
        />
        {Array.from({ length: 60 }, (_, i) => (
          <path
            key={i}
            d={i % 5 ? "M115 18v2" : "M115 18v5"}
            stroke="currentColor"
            opacity={i % 5 ? 0.3 : 0.65}
            transform={"rotate(" + 6 * i + " 115 115)"}
          />
        ))}
      </svg>
      <small>
        {timer?.cycle?.break
          ? "Break"
          : timer?.ends
            ? "Focusing"
            : timer
              ? "Paused"
              : "Ready"}
      </small>
      <strong role="timer">{timerLabel(seconds)}</strong>
      <span>
        Round {round} of {count}
      </span>
    </div>
  );
}
function History({ data, today, go, update }) {
  const [until, set] = useState(today),
    [project, select] = useState("");
  const range = days(add(date(until), -6), 7).map(key);
  const all = (data.focusRecords || []).filter((r) => range.includes(r.day));
  const groups = summarizeRecords(all);
  const rows = all.filter(
    (r) => !project || (r.project || "Unassigned") === project,
  );
  const minutes = range.map((d) =>
    project
      ? rows.filter((r) => r.day === d).reduce((s, r) => s + r.minutes, 0)
      : data.focusLog?.[d] || 0,
  );
  const max = Math.max(1, ...minutes);
  const sum = minutes.reduce((a, b) => a + b, 0);
  function shift(n) {
    set(
      n > 0 && key(add(date(until), 7)) > today
        ? today
        : key(add(date(until), n)),
    );
    select("");
  }
  function download() {
    const lines = range.map((d, i) =>
      [d, minutes[i], rows.filter((r) => r.day === d).length].join(","),
    );
    const a = document.createElement("a");
    a.download = "Focus-" + until + ".csv";
    a.href = URL.createObjectURL(
      new Blob(
        [["Date,Focus minutes,Recorded sessions", ...lines].join("\r\n")],
        { type: "text/csv" },
      ),
    );
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  }
  return (
    <div className="studioHistory">
      <div className="line wrap studioDates">
        <Icon
          icon={ChevronLeft}
          label="Earlier focus week"
          onClick={() => shift(-7)}
        />
        <b>
          {short(range[0])} – {short(until)}, {until.slice(0, 4)}
        </b>
        <Icon
          icon={ChevronRight}
          disabled={until === today}
          label="Later focus week"
          onClick={() => shift(7)}
        />
        <div className="spacer" />
        <select
          aria-label="History project"
          value={project}
          onChange={(e) => select(e.target.value)}
        >
          <option value="">All projects</option>
          {groups.map(([name]) => (
            <option key={name}>{name}</option>
          ))}
        </select>
        <button className="outline" onClick={download}>
          <Download />
          Export totals
        </button>
      </div>
      <div className="atlasColumns">
        <article className="atlasPanel">
          <div className="line wrap">
            <h2>{durationText(sum)} focused</h2>
            <div className="spacer" />
            <small>{rows.length} recorded sessions</small>
          </div>
          <div className="focusGraph">
            {range.map((d, i) => (
              <div key={d}>
                <small>{durationText(minutes[i])}</small>
                <div>
                  <i style={{ height: (100 * minutes[i]) / max + "%" }} />
                </div>
                <small>
                  {fmt(date(d), { weekday: "short" })} {+d.slice(-2)}
                </small>
              </div>
            ))}
          </div>
          <p>Daily totals include earlier sessions without project details.</p>
          <button className="outline" onClick={() => go("Weekly review")}>
            Open weekly review
            <ArrowUpRight />
          </button>
        </article>
        <article className="atlasPanel">
          <h2>Projects</h2>
          {groups.map(([name, n]) => (
            <button
              key={name}
              className="atlasRow"
              onClick={() => select(project === name ? "" : name)}
              aria-pressed={project === name}
            >
              <span>{name}</span>
              <b>{durationText(n)}</b>
            </button>
          ))}
          {!groups.length && (
            <small>Finish a work interval to see its project here.</small>
          )}
        </article>
      </div>
      <article className="atlasPanel">
        <div className="line wrap">
          <h2>Session log</h2>
          <div className="spacer" />
          {!!data.focusRecords?.length && (
            <button
              className="outline"
              onClick={() => {
                if (
                  confirm(
                    "Clear session details for every date and project? Daily focus minutes will be kept. This cannot be undone.",
                  ) &&
                  update({ focusRecords: [] })
                )
                  select("");
              }}
            >
              <Trash2 />
              Clear all details
            </button>
          )}
        </div>
        <small>
          Includes saved task titles and project names. Clearing details keeps
          daily minutes.
        </small>
        {rows.map((r, i) => (
          <div key={i} className="atlasRow">
            <Timer />
            <span>
              {r.title}
              <small>
                {r.project || "Unassigned"} · {r.routine} · {short(r.day)} ·{" "}
                {new Date(r.ends).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </small>
            </span>
            <strong>{durationText(r.minutes)}</strong>
          </div>
        ))}
        {!rows.length && <p>No sessions recorded in this selection.</p>}
      </article>
    </div>
  );
}
export function FocusStudio({
  data,
  update,
  now,
  today,
  go,
  change,
  openTask,
  capture,
}) {
  const settings = data.studio || defaultStudio();
  const [selected, choose] = useState(
      data.focus?.cycle?.name || settings.last || "Classic",
    ),
    [task, link] = useState(""),
    [modal, open] = useState(""),
    [history, browse] = useState(false),
    [immersive, immerse] = useState(false);
  useEffect(() => {
    const escape = (e) => {
      if (e.key === "Escape" && !document.querySelector("dialog[open]"))
        immerse(false);
    };
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, []);
  const timer = data.focus;
  const routines = [...presets, ...settings.routines];
  const routine = routines.find((r) => r.name === selected) || presets[0];
  const tasks = (data.tasks || [])
    .filter((t) => t.status !== "Done")
    .sort(taskOrder);
  const queue = availableQueue(data),
    ids = queue.map((t) => t.id);
  const picked = timer
    ? data.tasks?.find((t) => t.id === timer.taskId)
    : tasks.find((t) => t.id === task);
  const total = data.focusLog?.[today] || 0;
  const save = (patch) => update({ studio: { ...settings, ...patch } });
  const commit = (queue) => save({ queue });
  const close = () => open("");
  function start() {
    if (timer) return;
    update({
      studio: { ...settings, last: routine.name },
      focus: {
        ...setTimer(picked?.id || "", routine.work, Date.now()),
        cycle: { ...routine, round: 1, break: false },
      },
    });
  }
  const rest = timer?.cycle?.break;
  function toggle() {
    if (!timer) return start();
    update({ focus: toggleTimer(timer, Date.now()) });
  }
  function stop() {
    if (
      confirm(
        "End this routine? Completed work stays in your history. The current interval will be discarded.",
      )
    )
      update({ focus: null });
  }
  return (
    <section
      className={"content studioPage" + (immersive ? " immersiveStudio" : "")}
    >
      <header className="line wrap">
        <div>
          <h1>Focus studio</h1>
          <small>
            Today · {durationText(total)} of {durationText(settings.goal)}
          </small>
        </div>
        <div className="spacer" />
        <div className="atlasTabs">
          <button aria-pressed={!history} onClick={() => browse(false)}>
            Session
          </button>
          <button aria-pressed={history} onClick={() => browse(true)}>
            History
          </button>
        </div>
        <button className="outline" onClick={() => open("goal")}>
          <Target />
          Daily target
        </button>
        <button className="outline" onClick={() => capture("note")}>
          <NotebookPen />
          Capture idea
        </button>
      </header>
      {history ? (
        <History {...{ data, today, go, update }} />
      ) : (
        <>
          <div className={"studioStage scene" + settings.scene}>
            <Scene name={settings.scene} hour={now.getHours()} />
            <div className="stageTools line">
              <span>
                <Sunset />
                {settings.scene}
              </span>
              <div className="spacer" />
              <Icon
                label={immersive ? "Leave immersion" : "Immerse"}
                icon={immersive ? Minimize2 : Maximize2}
                onClick={() => immerse(!immersive)}
              />
            </div>
            <div className="stageCenter">
              <Dial {...{ timer, routine }} />
              <h2>{rest ? "Take a break" : picked?.title || "Open session"}</h2>
              <small>
                {timer?.cycle?.name ||
                  (timer ? "Single session" : routine.name)}{" "}
                ·{" "}
                {rest
                  ? "Resume when you’re ready"
                  : picked?.project || "Personal focus"}
              </small>
              <div className="line stagePlay">
                {timer && (
                  <Icon icon={Square} label="End routine" onClick={stop} />
                )}
                <button className="playAction" onClick={toggle}>
                  {timer?.ends ? <Pause /> : <Play />}
                  {!timer
                    ? "Start focus"
                    : timer.ends
                      ? "Pause"
                      : rest
                        ? "Start break"
                        : timer.remaining === timer.minutes * 60
                          ? "Start round"
                          : "Resume"}
                </button>
                {rest && (
                  <Icon
                    icon={SkipForward}
                    label="Skip break"
                    onClick={() => update({ focus: nextPhase(timer) })}
                  />
                )}
              </div>
            </div>
            <div className="sceneChooser">
              {scenes.map((s) => (
                <button
                  key={s}
                  aria-label={"Scene " + s}
                  aria-pressed={settings.scene === s}
                  title={s}
                  onClick={() => save({ scene: s })}
                >
                  <i className={"swatch" + s} />
                </button>
              ))}
            </div>
          </div>
          <div className="atlasColumns">
            <div className="atlasStack">
              <article className="atlasPanel">
                <div className="line wrap">
                  <h2>Routine</h2>
                  <div className="spacer" />
                  <button
                    disabled={!!timer}
                    className="outline"
                    onClick={() => open("routine")}
                  >
                    <Plus />
                    Custom routine
                  </button>
                </div>
                <div className="routineGrid">
                  {routines.map((r) => (
                    <button
                      key={r.name}
                      aria-pressed={
                        (timer ? timer.cycle?.name : selected) === r.name
                      }
                      disabled={!!timer}
                      onClick={() => choose(r.name)}
                    >
                      <Timer />
                      <b>{r.name}</b>
                      <small>{describe(r)}</small>
                    </button>
                  ))}
                </div>
                {settings.routines.some((r) => r.name === selected) &&
                  !timer && (
                    <button
                      onClick={() => {
                        if (
                          confirm("Delete this custom routine?") &&
                          save({
                            last:
                              settings.last === selected
                                ? "Classic"
                                : settings.last,
                            routines: settings.routines.filter(
                              (r) => r.name !== selected,
                            ),
                          })
                        )
                          choose("Classic");
                      }}
                    >
                      <Trash2 />
                      Remove selected routine
                    </button>
                  )}
                <div className="studioTask line wrap">
                  <label>
                    Work on
                    <select
                      aria-label="Focus task"
                      disabled={!!timer}
                      value={picked?.id || ""}
                      onChange={(e) => link(e.target.value)}
                    >
                      <option value="">Open session</option>
                      {tasks.map((t) => (
                        <option value={t.id} key={t.id}>
                          {t.title}
                        </option>
                      ))}
                      {picked?.status === "Done" && (
                        <option value={picked.id}>{picked.title}</option>
                      )}
                    </select>
                  </label>
                  {picked && picked.status !== "Done" && (
                    <button
                      className="outline"
                      onClick={() => change({ ...picked, status: "Done" })}
                    >
                      <CheckCircle2 />
                      Finish task
                    </button>
                  )}
                </div>
                <small>
                  Start each interval when ready. Pauses and breaks don’t count
                  toward your target.
                </small>
              </article>
              <article className="atlasPanel dailyGoal">
                <div className="line">
                  <h2>Today’s focus</h2>
                  <div className="spacer" />
                  <strong>{Math.round((total / settings.goal) * 100)}%</strong>
                </div>
                <div className="projectTrack">
                  <span
                    style={{
                      width: Math.min(100, (100 * total) / settings.goal) + "%",
                    }}
                  />
                </div>
                <small>
                  {total >= settings.goal
                    ? "Daily target reached"
                    : durationText(settings.goal - total) + " to go"}{" "}
                  · {durationText(settings.goal)} target
                </small>
              </article>
            </div>
            <article className="atlasPanel queuePanel">
              <div className="line">
                <h2>Focus queue</h2>
                <div className="spacer" />
                <Icon
                  icon={Plus}
                  label="Add to focus queue"
                  onClick={() => open("queue")}
                />
              </div>
              {!queue.length && (
                <div className="emptyQueue">
                  <ListPlus />
                  <h3>Plan your next session</h3>
                  <p>
                    Choose open tasks and arrange them in the order you want to
                    work.
                  </p>
                  <button className="outline" onClick={() => open("queue")}>
                    Choose tasks
                  </button>
                </div>
              )}
              {queue.map((t, i) => (
                <div key={t.id} className="queueRow">
                  <div className="line">
                    <button
                      className="queueTask"
                      disabled={!!timer}
                      aria-pressed={picked?.id === t.id}
                      onClick={() => link(t.id)}
                    >
                      <b>{i + 1}</b>
                      <span>
                        {t.title}
                        <small>
                          {t.project || "Inbox"} · {durationText(t.estimate)}
                        </small>
                      </span>
                    </button>
                  </div>
                  <div className="line">
                    <button onClick={() => openTask(t)}>Edit</button>
                    <div className="spacer" />
                    <Icon
                      icon={ArrowUp}
                      label={"Move up " + t.title}
                      disabled={!i}
                      onClick={() => commit(moveInQueue(ids, t.id, -1))}
                    />
                    <Icon
                      icon={ArrowDown}
                      label={"Move down " + t.title}
                      disabled={i === ids.length - 1}
                      onClick={() => commit(moveInQueue(ids, t.id, 1))}
                    />
                    <Icon
                      icon={X}
                      label={"Remove from queue " + t.title}
                      onClick={() => commit(ids.filter((id) => id !== t.id))}
                    />
                  </div>
                </div>
              ))}
              <button
                className="outline"
                onClick={() => openTask(freshTask(today))}
              >
                <Plus />
                Create task
              </button>
            </article>
          </div>
        </>
      )}
      {modal === "routine" && (
        <RoutineEditor
          settings={settings}
          initial={routine}
          save={save}
          close={(name) => {
            if (typeof name === "string") choose(name);
            close();
          }}
        />
      )}
      {modal === "queue" && (
        <QueuePicker {...{ tasks, commit, close }} queue={ids} />
      )}
      {modal === "goal" && (
        <Modal title="Daily focus target" close={close}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (save({ goal: Number(new FormData(e.target).get("minutes")) }))
                close();
            }}
          >
            <label>
              Minutes per day
              <input
                name="minutes"
                type="number"
                min={1}
                max={1440}
                defaultValue={settings.goal}
                required
              />
            </label>
            <small>
              This daily target is separate from goals in Weekly review.
            </small>
            <footer>
              <button className="primary">Save target</button>
            </footer>
          </form>
        </Modal>
      )}
    </section>
  );
}
