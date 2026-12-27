import { calculate } from "./money.js";
export const column = (n) => String.fromCharCode(65 + n);
export const freshSheet = (name = "Sheet 1", cells = {}) => ({
  id: crypto.randomUUID(),
  name,
  cells,
  threshold: 0,
});
export const newBook = (name, rows = []) => {
  const cells = {};
  if (rows.length) {
    ["Date", "Description", "Category", "Payment", "Amount", "Kind"].forEach(
      (v, i) => (cells[column(i) + 1] = v),
    );
    rows
      .slice(0, 998)
      .forEach((r, i) =>
        [
          r.date,
          r.label,
          r.category,
          r.payment,
          (r.amount / 100).toFixed(2),
          r.kind || "Expense",
        ].forEach(
          (v, j) =>
            (cells[column(j) + (i + 2)] = v.startsWith("=") ? "'" + v : v),
        ),
      );
  }
  return {
    id: crypto.randomUUID(),
    name,
    sheets: [freshSheet(rows.length ? "Transactions" : "Sheet 1", cells)],
  };
};
const fail = (message) => {
  throw Error(message);
};
function argsOf(source) {
  let args = [],
    level = 0,
    quote = false,
    start = 0;
  for (let i = 0; i < source.length; i++) {
    const c = source[i];
    if (c === '"') quote = !quote;
    if (quote) continue;
    if (c === "(") level++;
    if (c === ")") level--;
    if (c === "," && !level) {
      args.push(source.slice(start, i).trim());
      start = i + 1;
    }
  }
  if (quote || level) fail("#SYNTAX");
  return [...args, source.slice(start).trim()];
}
const numeric = (v) => typeof v === "number" || /^-?\d+(\.\d+)?$/.test(v);
const equals = (a, b) => String(a).toLowerCase() === String(b).toLowerCase();
const operators = {
  "=": equals,
  ">": (a, b) => +a > +b,
  "<": (a, b) => +a < +b,
  ">=": (a, b) => +a >= +b,
  "<=": (a, b) => +a <= +b,
  "<>": (a, b) => !equals(a, b),
};
export function evaluator(cells) {
  const cache = new Map(),
    active = new Set();
  function cell(ref) {
    if (cache.has(ref)) return cache.get(ref);
    if (active.has(ref)) fail("#CYCLE");
    if (active.size > 80) fail("#DEPTH");
    active.add(ref);
    try {
      const text = cells[ref] ?? "";
      const result = text.startsWith("=")
        ? expr(text.slice(1), 0)
        : text.startsWith("'")
          ? text.slice(1)
          : numeric(text)
            ? +text
            : text;
      if (typeof result === "number" && !Number.isFinite(result))
        fail("#NUMBER");
      cache.set(ref, result);
      return result;
    } finally {
      active.delete(ref);
    }
  }
  function range(token) {
    const m = /^([A-Z])([1-9]\d{0,2}):([A-Z])([1-9]\d{0,2})$/i.exec(
      token.toUpperCase(),
    );
    if (!m || m[1] > m[3] || +m[2] > +m[4]) fail("#RANGE");
    const values = [];
    for (let r = +m[2]; r <= +m[4]; r++)
      for (let c = m[1].charCodeAt(0); c <= m[3].charCodeAt(0); c++)
        values.push(cell(String.fromCharCode(c) + r));
    return values;
  }
  function expr(raw, depth) {
    if (depth > 16 || raw.length > 2048) fail("#DEPTH");
    const token = raw.trim();
    const read = (s) => expr(s, depth + 1);
    if (/^"[^"]*"$/.test(token)) return token.slice(1, -1);
    if (numeric(token)) return +token;
    if (/^[a-z][1-9]\d{0,2}$/i.test(token)) return cell(token.toUpperCase());
    // Split only at top-level arithmetic operators. Never run cell text as code.
    let level = 0,
      quoted = false,
      low = -1,
      high = -1,
      previous = "";
    for (let i = 0; i < token.length; i++) {
      const c = token[i];
      if (c === '"') quoted = !quoted;
      if (quoted || c.trim() === "") continue;
      if (c === "(") level++;
      if (c === ")") level--;
      if (level < 0) fail("#SYNTAX");
      if (level === 0 && previous && !"+-*/".includes(previous)) {
        if (c === "+" || c === "-") low = i;
        if (c === "*" || c === "/") high = i;
      }
      previous = c;
    }
    if (level || quoted) fail("#SYNTAX");
    const at = low >= 0 ? low : high;
    function number(part) {
      const v = read(part);
      if (v === "") return 0;
      if (!numeric(v)) fail("#VALUE");
      return Number(v);
    }
    if (at >= 0) {
      const a = number(token.slice(0, at)),
        b = number(token.slice(at + 1)),
        op = token[at];
      if (op === "/" && b === 0) fail("#DIV/0");
      const result =
        op === "+" ? a + b : op === "-" ? a - b : op === "*" ? a * b : a / b;
      if (!Number.isFinite(result)) fail("#NUMBER");
      return Number(result.toFixed(10));
    }
    if (token.startsWith("-")) return -number(token.slice(1));
    if (token.startsWith("(") && token.endsWith(")"))
      return read(token.slice(1, -1));
    const fn = /^([a-z]+)\((.*)\)$/i.exec(token);
    if (!fn) fail("#FORMULA");
    const op = fn[1].toUpperCase(),
      args = argsOf(fn[2]);
    if (op === "IF" && args.length === 3) {
      const cmp = /^([A-Z]\d+|[-.\d]+)\s*(<>|>=|<=|=|<|>)\s*(.+)$/i.exec(
        args[0],
      );
      if (!cmp) fail("#TEST");
      return read(args[operators[cmp[2]](read(cmp[1]), read(cmp[3])) ? 1 : 2]);
    }
    if (["LOOKUP", "XLOOKUP"].includes(op) && args.length === 3) {
      const find = read(args[0]),
        list = range(args[1]),
        output = range(args[2]);
      if (list.length !== output.length) fail("#RANGE");
      const i = list.findIndex((x) => equals(x, find));
      if (i < 0) fail("#N/A");
      return output[i];
    }
    if (
      !["COUNTIF", "SUMIF", "SUM", "MIN", "MAX", "AVERAGE", "COUNT"].includes(
        op,
      )
    )
      fail("#FORMULA");
    let list = range(args[0]);
    if (op === "COUNTIF" || op === "SUMIF") {
      if (args.length !== (op === "SUMIF" ? 3 : 2)) fail("#ARGS");
      const criteria = read(args[1]),
        cmp = /^(<>|>=|<=|=|<|>)(.*)$/.exec(String(criteria));
      const hits = list.map((v) =>
        cmp ? operators[cmp[1]](v, cmp[2]) : equals(v, criteria),
      );
      if (op === "COUNTIF") return hits.filter(Boolean).length;
      const values = range(args[2]);
      if (values.length !== hits.length) fail("#RANGE");
      list = values.filter((_, i) => hits[i]);
    } else if (
      args.length !== 1 ||
      !["SUM", "MIN", "MAX", "AVERAGE", "COUNT"].includes(op)
    )
      fail("#FORMULA");
    const nums = list.filter(numeric).map(Number);
    if (op === "COUNT") return nums.length;
    if (!nums.length) return 0;
    if (op === "MAX") return Math.max(...nums);
    if (op === "MIN") return Math.min(...nums);
    const n =
      nums.reduce((s, v) => s + v, 0) / (op === "AVERAGE" ? nums.length : 1);
    return Number(n.toFixed(10));
  }
  return (ref) => {
    try {
      return cell(ref);
    } catch (e) {
      return e.message;
    }
  };
}
export function fillDown(cells, start, end) {
  const result = { ...cells },
    letter = start[0],
    n = +start.slice(1),
    text = cells[start] || "";
  for (let i = n + 1; i <= end; i++) {
    const v = text.startsWith("=")
      ? text.replace(/"[^"]*"|\b([A-Z])([1-9]\d*)\b/gi, (s, c, r) =>
          c ? c + (+r + i - n) : s,
        )
      : text;
    if (v) result[letter + i] = v;
    else delete result[letter + i];
  }
  return result;
}
export function ledgerFormula(text, rows) {
  if (!/^=(?:COUNTIF|IF|X?LOOKUP|SUMIF)\(/i.test(text))
    return { value: calculate(text, rows) / 100, currency: true };
  if (/^=SUMIF\((C:C|F:F),/i.test(text))
    return { value: calculate(text, rows) / 100, currency: true };
  if (rows.length > 999) fail("Use a filter for up to 999 rows");
  const book = newBook("Visible", []);
  const cells = book.sheets[0].cells;
  rows.forEach((r, i) =>
    [
      r.date,
      r.label,
      r.category,
      r.payment,
      String(r.amount / 100),
      r.kind || "Expense",
    ].forEach(
      (v, j) => (cells[column(j) + (i + 1)] = v.startsWith("=") ? "'" + v : v),
    ),
  );
  cells.Z1 = text.replace(
    /\b([A-F]):\1\b/gi,
    (_, c) => c + "1:" + c + Math.max(1, rows.length),
  );
  const value = evaluator(cells)("Z1");
  return {
    value,
    currency: /^=SUMIF/i.test(text) && typeof value === "number",
  };
}
export async function exportBook(book) {
  const Excel = (await import("exceljs")).default;
  const wb = new Excel.Workbook();
  for (const sheet of book.sheets) {
    const tab = wb.addWorksheet(sheet.name, {
      views: [{ state: "frozen", xSplit: 1, ySplit: 1 }],
    });
    const read = evaluator(sheet.cells);
    for (const k of Object.keys(sheet.cells)) {
      const v = read(k);
      tab.getCell(k).value = v;
      tab.getColumn(k[0]).width = 22;
      if (sheet.threshold && typeof v === "number" && v >= sheet.threshold)
        tab.getCell(k).font = { bold: true, color: { argb: "FFB84634" } };
    }
  }
  return wb.xlsx.writeBuffer();
}
