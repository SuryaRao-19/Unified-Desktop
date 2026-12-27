export const presets = [
  { name: "Classic", work: 25, rest: 5, rounds: 4 },
  { name: "Deep work", work: 50, rest: 10, rounds: 2 },
  { name: "Sprint", work: 15, rest: 3, rounds: 3 },
  { name: "Single", work: 30, rest: 5, rounds: 1 },
];
const inRange = (n, max) => Number.isInteger(n) && n >= 1 && n <= max;
export const validRoutine = (r) =>
  !!r &&
  typeof r.name === "string" &&
  r.name.trim().length > 0 &&
  r.name.length <= 40 &&
  inRange(r.work, 180) &&
  inRange(r.rest, 60) &&
  inRange(r.rounds, 12);
export function validStudio({ studio, focus, focusRecords }, isDate) {
  if (
    studio !== undefined &&
    (!studio ||
      !Array.isArray(studio.queue) ||
      !studio.queue.every((k) => typeof k === "string" && k.length > 0) ||
      new Set(studio.queue).size !== studio.queue.length ||
      !Array.isArray(studio.routines) ||
      !studio.routines.every(validRoutine) ||
      new Set([...presets, ...studio.routines].map((r) => r.name.toLowerCase()))
        .size !==
        presets.length + studio.routines.length ||
      (studio.last !== undefined &&
        ![...presets, ...studio.routines].some(
          (r) => r.name === studio.last,
        )) ||
      !inRange(studio.goal, 1440) ||
      !["Dunes", "Terraces", "Valley", "Harbor", "Lake", "Quiet"].includes(
        studio.scene,
      ))
  )
    return false;
  const c = focus?.cycle;
  if (
    c !== undefined &&
    (!c ||
      !validRoutine(c) ||
      !inRange(c.round, c.rounds) ||
      typeof c.break !== "boolean" ||
      (c.break && c.round >= c.rounds) ||
      focus.minutes !== (c.break ? c.rest : c.work))
  )
    return false;
  return (
    focusRecords === undefined ||
    (Array.isArray(focusRecords) &&
      focusRecords.every(
        (r) =>
          r &&
          isDate(r.day) &&
          inRange(r.minutes, 180) &&
          Number.isSafeInteger(r.ends) &&
          r.ends > 0 &&
          r.ends <= 8640000000000000 &&
          [r.title, r.project, r.routine, r.taskId].every(
            (s) => typeof s === "string",
          ),
      ))
  );
}
export const defaultStudio = () => ({
  queue: [],
  routines: [],
  goal: 90,
  scene: "Dunes",
});
export function availableQueue(data) {
  const tasks = new Map(
    (data.tasks || []).filter((t) => t.status !== "Done").map((t) => [t.id, t]),
  );
  return (data.studio?.queue || []).map((id) => tasks.get(id)).filter(Boolean);
}
export function nextPhase(t) {
  const c = t.cycle;
  if (!c || c.round === c.rounds) return null;
  const minutes = c.break ? c.work : c.rest;
  return {
    taskId: t.taskId,
    minutes,
    ends: 0,
    remaining: minutes * 60,
    cycle: { ...c, break: !c.break, round: c.round + (c.break ? 1 : 0) },
  };
}
export function moveInQueue(ids, id, by) {
  const at = ids.indexOf(id);
  if (at < 0 || at + by < 0 || at + by >= ids.length) return ids;
  const result = [...ids];
  result.splice(at, 1);
  result.splice(at + by, 0, id);
  return result;
}
export function summarizeRecords(records) {
  const groups = new Map();
  for (const r of records) {
    const k = r.project || "Unassigned";
    groups.set(k, (groups.get(k) || 0) + r.minutes);
  }
  return [...groups].sort((a, b) => b[1] - a[1]);
}
