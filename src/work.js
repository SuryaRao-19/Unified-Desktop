import { nextPhase } from "./routines.js";
import { key, add, date, month, fmt } from "./model.js";
export const stages = ["To do", "In progress", "Done"];
export const importance = ["High", "Medium", "Low"];
export const cadences = ["Once", "Daily", "Weekly", "Monthly"];
export const projectColor = (name) =>
  ["#7863da", "#199984", "#4583d0", "#d57647", "#be5585", "#599049"][
    Array.from(name || "Inbox").reduce((s, c) => s + c.charCodeAt(0), 0) % 6
  ];
export const freshTask = (due = "", project = "") => ({
  id: crypto.randomUUID(),
  title: "",
  priority: "Medium",
  status: "To do",
  due,
  project,
  notes: "",
  estimate: 30,
  steps: [],
  repeat: "Once",
  doneOn: "",
});
export function newWorkspace(today) {
  const stamp = key(today);
  return {
    home: { name: "", startup: "Dashboard", hidden: [], scene: "Terraces" },
    tasks: [
      {
        ...freshTask(stamp, "Studio"),
        title: "Review the design brief",
        priority: "High",
        status: "In progress",
        steps: [
          { title: "Gather references", done: true },
          { title: "Outline next steps", done: false },
        ],
      },
      {
        ...freshTask(stamp, "Study"),
        title: "Prepare for the DBMS exam",
        estimate: 45,
      },
      {
        ...freshTask(stamp, "Personal"),
        title: "Pick up groceries",
        priority: "Low",
        estimate: 20,
      },
      {
        ...freshTask(stamp, "Personal"),
        title: "Morning walk",
        priority: "Low",
        estimate: 20,
        status: "Done",
        doneOn: stamp,
      },
      {
        ...freshTask(key(add(today, 1)), "Studio"),
        title: "Send project update",
        estimate: 15,
      },
    ].map((task, i) => ({ ...task, id: "starter-" + i, sample: true })),
  };
}
export const finished = (t) => t.status === "Done";
export const late = (t, today) => !finished(t) && !!t.due && t.due < today;
export function dueLabel(due, today) {
  if (!due) return "No date";
  if (due === today) return "Today";
  if (due === key(add(date(today), 1))) return "Tomorrow";
  return fmt(date(due), {
    month: "short",
    day: "numeric",
    ...(due.slice(0, 4) !== today.slice(0, 4) ? { year: "numeric" } : {}),
  });
}
export function taskOrder(a, b) {
  return (
    Number(finished(a)) - Number(finished(b)) ||
    (a.due || "9999").localeCompare(b.due || "9999") ||
    importance.indexOf(a.priority) - importance.indexOf(b.priority)
  );
}
export function filterTasks(
  tasks,
  { today, view, project, priority, query, sort },
) {
  const next = key(add(date(today), 7));
  const list = tasks.filter((t) => {
    if (project && project !== (t.project || "Inbox")) return false;
    if (priority && t.priority !== priority) return false;
    if (
      query &&
      ![t.title, t.project, t.notes, ...t.steps.map((s) => s.title)]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase())
    )
      return false;
    switch (view) {
      case "Today":
        return t.due === today || late(t, today) || t.doneOn === today;
      case "Upcoming":
        return !finished(t) && t.due > today && t.due <= next;
      case "Overdue":
        return late(t, today);
      case "Unscheduled":
        return !finished(t) && !t.due;
      case "Done":
        return finished(t);
      case "Open":
        return !finished(t);
      default:
        return true;
    }
  });
  if (sort === "Priority")
    return list.sort(
      (a, b) =>
        importance.indexOf(a.priority) - importance.indexOf(b.priority) ||
        taskOrder(a, b),
    );
  if (sort === "Estimate")
    return list.sort((a, b) => a.estimate - b.estimate || taskOrder(a, b));
  if (sort === "Newest") return list;
  return list.sort(taskOrder);
}
export function nextDue(task, today) {
  const from = date(task.due || today);
  return key(
    task.repeat === "Monthly"
      ? month(from, 1)
      : add(from, task.repeat === "Daily" ? 1 : 7),
  );
}
// Each occurrence can spawn one successor. Reopening and completing it again never clones twice.
export function taskPatch(data, task, today) {
  const prior = (data.tasks || []).find((t) => t.id === task.id);
  const changed = {
    ...task,
    sample: false,
    doneOn: finished(task) ? prior?.doneOn || today : "",
  };
  const tasks = [...(data.tasks || [])];
  if (prior) tasks[tasks.indexOf(prior)] = changed;
  else tasks.unshift(changed);
  if (
    finished(changed) &&
    !finished(prior || {}) &&
    changed.repeat !== "Once" &&
    !changed.spawned
  ) {
    const successor = {
      ...changed,
      id: crypto.randomUUID(),
      due: nextDue(changed, today),
      doneOn: "",
      status: "To do",
      steps: changed.steps.map((s) => ({ ...s, done: false })),
    };
    changed.spawned = true;
    tasks.unshift(successor);
  }
  const events = data.events.map((e) =>
    e.taskId === changed.id && e.title === prior?.title
      ? { ...e, title: changed.title }
      : e,
  );
  return { tasks, events };
}
export function removeTasks(data, ids) {
  return {
    tasks: data.tasks.filter((t) => !ids.includes(t.id)),
    events: data.events.filter((e) => !ids.includes(e.taskId)),
    focus: ids.includes(data.focus?.taskId) ? null : data.focus || null,
  };
}
export function blockFor(task, from, start) {
  return {
    id: "block-" + task.id,
    taskId: task.id,
    title: task.title,
    type: "Work",
    date: from,
    start,
    end: start + task.estimate,
    notes: "",
    repeat: "Never",
    alert: 15,
  };
}
export function secondsLeft(timer, now) {
  if (!timer) return 0;
  return timer.ends
    ? Math.max(0, Math.ceil((timer.ends - now) / 1000))
    : timer.remaining;
}
export const timerLabel = (s) =>
  String(Math.floor(s / 60)).padStart(2, "0") +
  ":" +
  String(s % 60).padStart(2, "0");
export const setTimer = (taskId, minutes, now) => ({
  taskId,
  minutes,
  remaining: minutes * 60,
  ends: now + minutes * 60000,
});
export function toggleTimer(timer, now) {
  return {
    ...timer,
    remaining: secondsLeft(timer, now),
    ends: timer.ends ? 0 : now + timer.remaining * 1000,
  };
}
export function finishTimer(data, now) {
  const t = data.focus;
  if (!t?.ends || now < t.ends) return null;
  const day = key(new Date(t.ends));
  const focus = nextPhase(t);
  if (t.cycle?.break) return { focus };
  const task = data.tasks?.find((task) => task.id === t.taskId);
  const entry = {
    day,
    ends: t.ends,
    taskId: t.taskId,
    minutes: t.minutes,
    title: task?.title || "Open session",
    project: task?.project || "",
    routine: t.cycle?.name || "Single session",
  };
  return {
    focus,
    focusRecords: [entry, ...(data.focusRecords || [])],
    focusLog: {
      ...data.focusLog,
      [day]: (data.focusLog?.[day] || 0) + t.minutes,
    },
  };
}
export function taskCheck(t, isDate) {
  return (
    typeof t.id === "string" &&
    !!t.id &&
    [t.title, t.project, t.notes].every((s) => typeof s === "string") &&
    !!t.title.trim() &&
    stages.includes(t.status) &&
    cadences.includes(t.repeat) &&
    importance.includes(t.priority) &&
    Number.isInteger(t.estimate) &&
    t.estimate > 0 &&
    t.estimate <= 720 &&
    (t.due === "" || isDate(t.due)) &&
    (finished(t) ? isDate(t.doneOn) : t.doneOn === "") &&
    Array.isArray(t.steps) &&
    t.steps.every(
      (s) => s && typeof s.title === "string" && typeof s.done === "boolean",
    )
  );
}
export const panels = [
  "Schedule",
  "Tasks",
  "Focus",
  "Expenses",
  "WatchVault",
  "Journal",
];
export const landing = [
  "Notes desk",
  "Focus studio",
  "Projects",
  "Weekly review",
  "Habits",
  "Week planner",
  "Dashboard",
  "Calendar",
  "Tasks",
  "WatchVault",
  "Expenses",
];
export function validWorkspace(data, isDate) {
  const { home, focus, focusLog, tasks } = data;
  if (home?.hidePins !== undefined && typeof home.hidePins !== "boolean")
    return false;
  if (home?.hideHabits !== undefined && typeof home.hideHabits !== "boolean")
    return false;
  if (
    home?.scene !== undefined &&
    !["Lake", "Harbor", "Quiet", "Valley", "Terraces", "Dunes"].includes(
      home.scene,
    )
  )
    return false;
  if (
    home?.widths !== undefined &&
    (!home.widths ||
      typeof home.widths !== "object" ||
      Array.isArray(home.widths) ||
      !Object.entries(home.widths).every(
        ([p, w]) =>
          panels.includes(p) &&
          (["Half", "Full"].includes(w) ||
            (panels.indexOf(p) >= 2 && w === "Small")),
      ))
  )
    return false;
  if (home?.compact !== undefined && typeof home.compact !== "boolean")
    return false;
  if (
    home?.order !== undefined &&
    (!Array.isArray(home.order) ||
      home.order.length !== panels.length ||
      !panels.every((p) => home.order.includes(p)))
  )
    return false;
  if (
    home !== undefined &&
    (!home ||
      typeof home.name !== "string" ||
      !landing.includes(home.startup) ||
      !Array.isArray(home.hidden) ||
      !home.hidden.every((p) => panels.includes(p)))
  )
    return false;
  if (
    focusLog !== undefined &&
    (!focusLog ||
      Array.isArray(focusLog) ||
      typeof focusLog !== "object" ||
      !Object.entries(focusLog).every(
        ([k, n]) => isDate(k) && Number.isSafeInteger(n) && n >= 0,
      ))
  )
    return false;
  if (
    focus != null &&
    (![focus.minutes, focus.remaining, focus.ends].every(
      Number.isSafeInteger,
    ) ||
      focus.minutes < 1 ||
      focus.minutes > 180 ||
      focus.ends < 0 ||
      focus.ends > 8640000000000000 ||
      focus.remaining < 0 ||
      focus.remaining > focus.minutes * 60 ||
      !(focus.taskId === "" || tasks?.some((t) => t.id === focus.taskId)))
  )
    return false;
  return true;
}
