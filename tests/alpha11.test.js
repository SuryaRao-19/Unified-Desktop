import test from "node:test";
import assert from "node:assert/strict";
import { evaluator, fillDown, newBook, exportBook } from "../src/workbook.js";
import {
  accountBalance,
  baseFinance,
  bankRows,
  validWealth,
  validExtras,
  forecast,
  outliers,
  loanInfo,
  statementDate,
  pivot,
} from "../src/wealth.js";
import { yearReport } from "../src/diaryTools.js";
import {
  createVault,
  seal,
  issueRecovery,
  recoverJournal,
  openVault,
} from "../src/crypto.js";
const rows = bankRows(
  'Date,Description,Amount\n03/04/2026,"Food, lunch",-10.20\n04/04/2026,Salary,1000',
  "Cash",
  "DMY",
);
test("statement dates and signed amounts", () => {
  assert.equal(rows[0].date, "2026-04-03");
  assert.equal(rows[0].label, "Food, lunch");
  assert.equal(rows[1].kind, "Income");
  assert.equal(rows[0].amount, 1020);
  assert.equal(pivot(rows, "Payment")[0].balance, 98980);
});
test("rejects ambiguous debits and credits", () =>
  assert.throws(() =>
    bankRows(
      "Date,Description,Debit,Credit\n2026-01-01,Two,20,90",
      "Cash",
      "DMY",
    ),
  ));
test("account transfer conserves net assets", () => {
  const w = baseFinance();
  w.accounts = ["Cash", "Bank"].map((name) => ({
    name,
    id: name,
    opening: 0,
    cycle: 1,
    limit: 0,
    type: "Cash",
  }));
  w.transfers = [
    { from: "Cash", to: "Bank", amount: 900, date: "2026-04-04", id: "T" },
  ];
  assert.ok(validWealth(w));
  assert.deepEqual(
    w.accounts.map((a) => accountBalance(w, a, rows, "2026-04-04")),
    [98080, 900],
  );
  w.transfers[0].to = "Cash";
  assert.ok(!validWealth(w));
});
test("short month statement close", () =>
  assert.equal(statementDate({ cycle: 31 }, "2028-03-01"), "2028-02-29"));
test("interest free loans stop after term", () => {
  const l = {
    principal: 120000,
    rate: 0,
    term: 12,
    paid: 11,
    date: "2025-05-01",
  };
  assert.deepEqual(loanInfo(l), {
    emi: 10000,
    remaining: 10000,
    interest: 0,
    next: "2026-04-01",
  });
  assert.equal(forecast(rows, [], [l], "2026-03-31").net, 88980);
  assert.equal(loanInfo({ ...l, paid: 12 }).next, null);
});
test("outlier compares with prior median only", () => {
  const records = [100, 200, 300, 1200, 900].map((amount) => ({
    ...rows[0],
    amount,
  }));
  assert.equal(outliers(records)[0].median, 250);
  assert.ok(
    !validExtras({
      ...rows[0],
      split: { with: "A", owed: 1021, settled: false },
    }),
  );
});
test("formula conditions and lookups", () => {
  const read = evaluator({
    A1: "Lunch",
    A2: "Coffee",
    B1: "15",
    B2: "30",
    C1: '=SUMIF(A1:A2,"Lunch",B1:B2)',
    C2: '=COUNTIF(B1:B2,">20")',
    C3: '=IF(C2=1,XLOOKUP("Coffee",A1:A2,B1:B2),0)',
  });
  assert.deepEqual(["C1", "C2", "C3"].map(read), [15, 1, 30]);
});
test("no code execution or cycles", () => {
  const read = evaluator({ A1: "=A2", A2: "=A1", A3: "=alert(1)" });
  assert.equal(read("A1"), "#CYCLE");
  assert.equal(read("A3"), "#FORMULA");
});
test("fill preserves quoted text", () =>
  assert.equal(
    fillDown({ B2: '=IF(A2>10,"A2",0)' }, "B2", 4).B4,
    '=IF(A4>10,"A2",0)',
  ));
test("spreadsheet export preserves literal untrusted labels", async () => {
  const b = newBook("Test", [{ ...rows[0], label: "=A2" }]);
  assert.equal(evaluator(b.sheets[0].cells)("B2"), "=A2");
  assert.ok((await exportBook(b)).length > 1000);
});
test("multiple entries count one writing day", () => {
  const r = yearReport(
    { "2026-04-05": { text: "one" }, "2026-04-05~abc": { text: "two" } },
    2026,
  );
  assert.equal(r.count, 2);
  assert.equal(r.days, 1);
});
test("key recovery preserves media and rotates credentials", async () => {
  const pw = "long sample passphrase",
    next = "different sample passphrase";
  const v = await createVault(pw);
  const entries = {
    "2026-04-05": {
      text: "sample secret",
      mood: "Happy",
      media: [{ name: "file.pdf", src: "data:application/pdf;base64,QQ==" }],
    },
  };
  const issued = await issueRecovery(
    { ...v.record, ...(await seal(v.key, entries)) },
    pw,
  );
  assert.ok(!JSON.stringify(issued.record).includes(issued.code));
  await assert.rejects(recoverJournal(issued.record, "wrong", next));
  const reset = await recoverJournal(issued.record, issued.code, next);
  assert.deepEqual((await openVault(reset, next)).entries, entries);
  assert.equal(reset.recovery, undefined);
  await assert.rejects(openVault(reset, pw));
});
test("arithmetic uses precedence, parentheses and explicit divide errors", () => {
  const read = evaluator({
    B1: "20",
    B2: "10",
    C1: "=B1-B2*2",
    C2: "=(B1-B2)*2",
    C3: "=SUM(B1:B2)/0",
    C4: "=SUM(B1:B2)*-1.5",
  });
  assert.deepEqual(["C1", "C2", "C3", "C4"].map(read), [0, 20, "#DIV/0", -45]);
});
