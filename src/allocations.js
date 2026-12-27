import { categoryOf, isIncome } from "./ledger.js";
export const categoryKey = (name) => name.trim().toLowerCase();
export function validAllocations(data) {
  if (data === undefined) return true;
  if (!data || Array.isArray(data) || typeof data !== "object") return false;
  return Object.entries(data).every(
    ([m, caps]) =>
      /^\d{4}-(0[1-9]|1[0-2])$/.test(m) &&
      Array.isArray(caps) &&
      caps.every(
        (c) =>
          c &&
          typeof c.name === "string" &&
          c.name.trim() &&
          Number.isSafeInteger(c.limit) &&
          c.limit > 0,
      ) &&
      new Set(caps.map((c) => categoryKey(c.name))).size === caps.length &&
      Number.isSafeInteger(caps.reduce((s, c) => s + c.limit, 0)),
  );
}
export function mergeLimits(existing, prior) {
  const present = new Set(existing.map((c) => categoryKey(c.name)));
  return existing.concat(
    prior.filter((c) => !present.has(categoryKey(c.name))),
  );
}
export function budgetReview(rows, period, caps = []) {
  const costs = new Map();
  for (const row of rows) {
    if (!row.date.startsWith(period) || isIncome(row)) continue;
    const k = categoryKey(categoryOf(row));
    costs.set(k, (costs.get(k) || 0) + row.amount);
  }
  const categories = caps
    .map((c) => {
      const used = costs.get(categoryKey(c.name)) || 0;
      costs.delete(categoryKey(c.name));
      const ratio = used / c.limit;
      const state =
        used > c.limit
          ? "Over limit"
          : used === c.limit
            ? "At limit"
            : ratio >= 0.8
              ? "Near limit"
              : "On track";
      return { ...c, used, ratio, state, remaining: c.limit - used };
    })
    .sort((a, b) => b.ratio - a.ratio);
  return {
    categories,
    allocated: caps.reduce((n, c) => n + c.limit, 0),
    alerts: categories.filter((c) => c.state !== "On track"),
    outside: [...costs.values()].reduce((s, n) => s + n, 0),
  };
}
