import { key, date, add, monday, days } from "./model.js";
import { taskOrder, finished } from "./work.js";
import { dailyPlan } from "./planning.js";
import { statusOn } from "./habits.js";
import { overview } from "./ledger.js";

export const hues = [
  "#6b58cf",
  "#178578",
  "#3677c5",
  "#c2663b",
  "#b34c79",
  "#628134",
];
export const nameOf = (t) => t.project || "Inbox";
const text = (s, max) => typeof s === "string" && s.length <= max;
const unique = (items, read) => new Set(items.map(read)).size === items.length;
export function validProjects(items, isDate) {
  return (
    items === undefined ||
    (Array.isArray(items) &&
      items.every(
        (p) =>
          p &&
          text(p.name, 48) &&
          p.name.trim() === p.name &&
          p.name &&
          text(p.goal, 300) &&
          hues.includes(p.color) &&
          typeof p.pinned === "boolean" &&
          typeof p.archived === "boolean" &&
          (p.target === "" || isDate(p.target)) &&
          Array.isArray(p.milestones) &&
          p.milestones.every(
            (m) =>
              m &&
              text(m.id, 80) &&
              m.id &&
              text(m.title, 120) &&
              m.title.trim() &&
              isDate(m.date) &&
              typeof m.done === "boolean",
          ) &&
          unique(p.milestones, (m) => m.id),
      ) &&
      unique(items, (p) => p.name))
  );
}
export function projectInfo(data) {
  const metadata = new Map((data.projects || []).map((p) => [p.name, p]));
  const names = [
    ...new Set([
      ...(data.projects || []).map((p) => p.name),
      ...(data.tasks || []).map(nameOf),
    ]),
  ];
  return names
    .map((name, i) => ({
      name,
      goal: "",
      color: hues[i % hues.length],
      target: "",
      milestones: [],
      archived: false,
      pinned: false,
      ...metadata.get(name),
    }))
    .sort(
      (a, b) =>
        Number(b.pinned) - Number(a.pinned) || a.name.localeCompare(b.name),
    );
}
export function projectPatch(data, p, old = p.name) {
  const rename = old !== p.name;
  if (
    rename &&
    projectInfo(data).some(
      (other) =>
        other.name.toLowerCase() === p.name.toLowerCase() && other.name !== old,
    )
  )
    throw Error("A project already uses that name.");
  const patch = {
    projects: [...(data.projects || []).filter((v) => v.name !== old), p],
  };
  if (rename && old !== null)
    patch.tasks = (data.tasks || []).map((t) =>
      nameOf(t) === old ? { ...t, project: p.name, sample: false } : t,
    );
  return patch;
}
export function progress(data, p, today, group, links) {
  const tasks = (
    group || (data.tasks || []).filter((t) => nameOf(t) === p.name)
  ).sort(taskOrder);
  const open = tasks.filter((t) => !finished(t));
  const done = tasks.length - open.length;
  const late = open.filter((t) => t.due && t.due < today);
  const remaining = open.reduce((sum, t) => sum + t.estimate, 0);
  const linked =
    links ||
    new Map(data.events.filter((e) => e.taskId).map((e) => [e.taskId, e]));
  const unplanned = open.filter((t) => !linked.has(t.id));
  const milestones = p.milestones
    .slice()
    .sort(
      (a, b) => Number(a.done) - Number(b.done) || a.date.localeCompare(b.date),
    );
  return {
    tasks,
    open,
    done,
    late,
    remaining,
    unplanned,
    linked,
    milestones,
    percent: tasks.length ? Math.round((100 * done) / tasks.length) : 0,
  };
}
export function weekData(data, start) {
  const week = days(monday(start), 7).map((d) => {
    const day = key(d),
      plan = dailyPlan(data.events, d);
    const habits = (data.habits || [])
      .map((h) => ({ ...statusOn(h, day), name: h.name }))
      .filter((h) => h.due);
    const tasks = (data.tasks || []).filter((t) => t.doneOn === day);
    const ledger = overview(data.rows.filter((r) => r.date === day));
    const viewings = (data.viewings || []).filter((v) => v.day === day);
    return {
      day,
      plan,
      habits,
      tasks,
      viewings,
      completed: tasks.length,
      booked: plan.minutes,
      focus: data.focusLog?.[day] || 0,
      scheduled: habits.length,
      checked: habits.filter((h) => h.done).length,
      spent: ledger.spent,
      income: ledger.income,
      watched: viewings.reduce((n, v) => n + v.count, 0),
    };
  });
  const totals = {};
  for (const field of [
    "completed",
    "booked",
    "focus",
    "scheduled",
    "checked",
    "spent",
    "income",
    "watched",
  ])
    totals[field] = week.reduce((total, d) => total + d[field], 0);
  return { week, totals, start: week[0].day, end: week[6].day };
}
export function rollOptions(data, end) {
  return (data.tasks || [])
    .filter((t) => !finished(t) && t.due && t.due <= end)
    .sort(taskOrder);
}
export function rollPatch(data, end, ids, to) {
  const min = key(add(date(end), 1));
  if (!to || key(date(to)) !== to || to < min || to > key(add(date(end), 7)))
    throw Error("Select a date in the following week.");
  const allowed = new Set(rollOptions(data, end).map((t) => t.id));
  if (!ids.length || ids.some((id) => !allowed.has(id)))
    throw Error("Review your selection again.");
  const selected = new Set(ids);
  return {
    tasks: data.tasks.map((t) =>
      selected.has(t.id) ? { ...t, due: to, sample: false } : t,
    ),
  };
}
export function weekCSV(report, includeFinance) {
  const fields = exportFields(includeFinance);
  const header = ["Date", ...fields.map(([, label]) => label)];
  return [
    header,
    ...report.week.map((d) => [
      d.day,
      ...fields.map(([k]) =>
        ["spent", "income"].includes(k)
          ? reportValue(d, k).toFixed(2)
          : reportValue(d, k),
      ),
    ]),
  ]
    .map((row) => row.join(","))
    .join("\r\n");
}

export const goalLimits = { completed: 10000, focus: 10080, checked: 10000 };
export function validTargets(targets, isDate) {
  return (
    targets === undefined ||
    (!!targets &&
      typeof targets === "object" &&
      !Array.isArray(targets) &&
      Object.entries(targets).every(
        ([stamp, fields]) =>
          isDate(stamp) &&
          date(stamp).getDay() === 1 &&
          fields &&
          typeof fields === "object" &&
          !Array.isArray(fields) &&
          Object.keys(fields).length === 3 &&
          Object.entries(goalLimits).every(
            ([k, limit]) =>
              Number.isInteger(fields[k]) &&
              fields[k] >= 0 &&
              fields[k] <= limit,
          ),
      ))
  );
}
export function targetPatch(data, stamp, values) {
  const targets = { ...data.reviewTargets };
  if (Object.keys(goalLimits).some((k) => values[k] > 0))
    targets[stamp] = values;
  else delete targets[stamp];
  return { reviewTargets: targets };
}
export function exportFields(finance) {
  return [
    ["completed", "Tasks completed"],
    ["booked", "Calendar minutes"],
    ["focus", "Focus minutes"],
    ["checked", "Habits met"],
    ["scheduled", "Habits scheduled"],
    ["watched", "Viewing count"],
    ...(finance
      ? [
          ["spent", "Expenses INR"],
          ["income", "Income INR"],
        ]
      : []),
  ];
}
function reportValue(source, k) {
  return ["spent", "income"].includes(k) ? source[k] / 100 : source[k];
}
export async function weekXLSX(report, previous, finance, targets) {
  const Excel = (await import("exceljs")).default;
  const workbook = new Excel.Workbook();
  const fields = exportFields(finance);
  function sheet(name, headers, records) {
    const tab = workbook.addWorksheet(name, {
      views: [{ state: "frozen", xSplit: 1, ySplit: 1 }],
    });
    tab.addRow(headers);
    records.forEach((row) => tab.addRow(row));
    tab.eachRow((row, n) => {
      row.height = n === 1 ? 32 : 24;
      row.eachCell({ includeEmpty: true }, (cell, col) => {
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: {
            argb: n === 1 ? "FF3C356B" : n % 2 ? "FFF2F3FB" : "FFFFFFFF",
          },
        };
        cell.font = {
          name: "Calibri",
          size: 11,
          bold: n === 1 || col === 1,
          color: { argb: n === 1 ? "FFFFFFFF" : "FF26283D" },
        };
        cell.alignment = {
          vertical: "middle",
          horizontal: col === 1 ? "left" : "right",
          indent: 1,
        };
      });
    });
    tab.columns.forEach(
      (column, i) => (column.width = Math.max(20, headers[i].length + 6)),
    );
    tab.getColumn(1).width = 25;
    return tab;
  }
  const metrics = sheet(
    "Comparison",
    ["Measure", "Selected week", "Prior week", "Change", "Target"],
    fields.map(([k, label]) => [
      label,
      reportValue(report.totals, k),
      reportValue(previous.totals, k),
      reportValue({ [k]: report.totals[k] - previous.totals[k] }, k),
      targets?.[k] || null,
    ]),
  );
  fields.forEach(([k], i) => {
    if (k === "spent" || k === "income")
      for (const j of [2, 3, 4])
        metrics.getRow(i + 2).getCell(j).numFmt = "#,##0.00";
    const goal = targets?.[k];
    if (goal)
      metrics.getRow(i + 2).getCell(5).font = {
        bold: true,
        color: { argb: report.totals[k] >= goal ? "FF178276" : "FFAD5417" },
      };
  });
  for (const r of [report, previous]) {
    const tab = sheet(
      r.start,
      ["Date", ...fields.map(([, name]) => name)],
      r.week.map((d) => [d.day, ...fields.map(([k]) => reportValue(d, k))]),
    );
    if (finance) for (const j of [8, 9]) tab.getColumn(j).numFmt = "#,##0.00";
  }
  return workbook.xlsx.writeBuffer();
}
export function projectRows(data, today) {
  const groups = new Map();
  for (const t of data.tasks || []) {
    const name = nameOf(t);
    if (!groups.has(name)) groups.set(name, []);
    groups.get(name).push(t);
  }
  const links = new Map(
    data.events.filter((e) => e.taskId).map((e) => [e.taskId, e]),
  );
  return projectInfo(data).map((p) => ({
    p,
    q: progress(data, p, today, groups.get(p.name) || [], links),
  }));
}
export function projectOrder(a, b, sort) {
  const pin = Number(b.p.pinned) - Number(a.p.pinned);
  if (pin) return pin;
  if (sort === "Remaining time") return b.q.remaining - a.q.remaining;
  if (sort === "Most overdue") return b.q.late.length - a.q.late.length;
  if (sort === "Target date")
    return (a.p.target || "9999-12-31").localeCompare(
      b.p.target || "9999-12-31",
    );
  if (sort === "Progress") return b.q.percent - a.q.percent;
  return a.p.name.localeCompare(b.p.name);
}
