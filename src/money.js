import { date, key } from "./model.js";
export function amount(value) {
  const s = String(value).trim();
  if (!/^-?\d{1,12}(\.\d{1,2})?$/.test(s))
    throw Error("Enter a number with up to two decimal places.");
  const [units, fraction = ""] = s.replace("-", "").split(".");
  return (
    (s.startsWith("-") ? -1 : 1) *
    (Number(units) * 100 + Number(fraction.padEnd(2, "0")))
  );
}
export const money = (n) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(
    n / 100,
  );
export const columns = [
  "Date",
  "Description",
  "Category",
  "Payment",
  "Amount",
  "Kind",
];
export function row(values) {
  const [d, label, category, payment, value, kind = "Expense"] = values;
  if (values.length > 6 || !["Expense", "Income"].includes(kind || "Expense"))
    throw Error("Use five columns, plus an optional Expense or Income kind.");
  const cents = amount(value);
  if (kind === "Income" && cents < 0)
    throw Error("Use a positive amount for income.");
  if (
    typeof d !== "string" ||
    key(date(d)) !== d ||
    !/^\d{4}-\d{2}-\d{2}$/.test(d)
  )
    throw Error("Use YYYY-MM-DD for dates.");
  if (!String(label ?? "").trim()) throw Error("Description is required.");
  return {
    id: crypto.randomUUID(),
    date: d,
    label: String(label),
    category: String(category || "Other"),
    payment: String(payment || "UPI"),
    amount: cents,
    kind: kind || "Expense",
  };
}
export function parseRows(lines) {
  if (lines[0]?.[0] === "Date") {
    const headers = lines[0];
    if (
      headers.length < 5 ||
      headers.length > 6 ||
      headers.some((v, i) => v !== columns[i])
    )
      throw Error("Check the column order against an exported sheet.");
    lines = lines.slice(1);
  }
  if (!lines.length) throw Error("No expenses found.");
  if (lines.length > 10000)
    throw Error("Import at most 10,000 rows at a time.");
  return lines.map((v, i) => {
    try {
      return row(v);
    } catch (e) {
      throw Error("Row " + (i + 1) + ": " + e.message);
    }
  });
}
export async function loadWorkbook(file) {
  if (file.size > 5e6) throw Error("Choose a workbook under 5 MB.");
  const Excel = (await import("exceljs")).default;
  const book = new Excel.Workbook();
  await book.xlsx.load(await file.arrayBuffer());
  const lines = [];
  book.worksheets[0].eachRow((r) => {
    const values = r.values.slice(1);
    lines.push(
      values.map((v) => {
        if (v instanceof Date) return v.toISOString().slice(0, 10);
        if (v && typeof v === "object")
          throw Error(
            "Only plain cells are supported. Paste values instead of formulas.",
          );
        return v;
      }),
    );
  });
  return parseRows(lines);
}
export async function workbook(rows) {
  const Excel = (await import("exceljs")).default;
  const book = new Excel.Workbook();
  const sheet = book.addWorksheet("Expenses", {
    views: [{ state: "frozen", ySplit: 1 }],
  });
  sheet.addRow(columns);
  sheet.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
  sheet.getRow(1).eachCell(
    (c) =>
      (c.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FF7051D3" },
      }),
  );
  sheet.columns.forEach((c, i) => (c.width = [15, 36, 20, 18, 18, 16][i]));
  sheet.getColumn(5).numFmt = "#,##0.00";
  rows.forEach((r) =>
    sheet.addRow([
      r.date,
      r.label,
      r.category,
      r.payment,
      r.amount / 100,
      r.kind || "Expense",
    ]),
  );
  sheet.autoFilter = "A1:F1";
  return book.xlsx.writeBuffer();
}
// The calculator accepts a deliberately small grammar over visible rows.
// Never treat input as JavaScript or export it as an executable formula.
export function calculate(text, rows) {
  const plain = /^=(SUM|AVERAGE|MIN|MAX)\(E(\d*):E(\d*)\)$/i.exec(text.trim());
  const conditional = /^=SUMIF\((C:C|F:F),\s*"([^"]+)",\s*E:E\)$/i.exec(
    text.trim(),
  );
  let matches = rows,
    op = "SUM";
  if (plain) {
    op = plain[1].toUpperCase();
    const start = plain[2] ? +plain[2] : 1,
      end = plain[3] ? +plain[3] : rows.length;
    if (
      !start ||
      (end < start && rows.length) ||
      end > rows.length ||
      (plain[2] && !plain[3]) ||
      (!plain[2] && plain[3])
    )
      throw Error("Check row numbers");
    matches = rows.slice(start - 1, end);
  } else if (conditional) {
    matches = rows.filter(
      (r) =>
        (conditional[1].toUpperCase() === "C:C"
          ? r.category
          : r.kind || "Expense"
        ).toLowerCase() === conditional[2].toLowerCase(),
    );
  } else throw Error("Check formula");
  if (!matches.length) return 0;
  const sum = matches.reduce((s, r) => s + BigInt(r.amount), 0n);
  if (op === "MIN" || op === "MAX")
    return matches.reduce(
      (v, r) => (op === "MIN" ? Math.min(v, r.amount) : Math.max(v, r.amount)),
      matches[0].amount,
    );
  if (op === "AVERAGE") return Math.round(Number(sum) / matches.length);
  if (!Number.isSafeInteger(Number(sum))) throw Error("Total exceeds range");
  return Number(sum);
}
