import React, { useMemo, useState, useRef } from "react";
import {
  Plus,
  Trash2,
  Download,
  Sheet,
  ArrowDown,
  Undo2,
  Redo2,
} from "lucide-react";
import { Modal, Icon } from "./ui";
import {
  freshSheet,
  newBook,
  column,
  evaluator,
  fillDown,
  exportBook,
} from "./workbook.js";

export function downloadBlob(blob, name) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
}
const examples = [
  "=B2-C2",
  "=SUM(B2:B10)*0.1",
  "=SUM(B2:B10)",
  "=AVERAGE(B2:B10)",
  '=COUNTIF(A2:A10,"Food")',
  '=SUMIF(A2:A10,"Food",B2:B10)',
  '=IF(B2>1000,"High","OK")',
  '=XLOOKUP("Food",A2:A10,B2:B10)',
];
export function Books({ w, save, filtered, undo, redo, past, future }) {
  const [bid, bookTo] = useState(""),
    [sid, sheetTo] = useState(""),
    [modal, open] = useState(""),
    [error, fail] = useState("");
  const book = w.books.find((b) => b.id === bid) || w.books[0];
  const sheet = book?.sheets.find((s) => s.id === sid) || book?.sheets[0];
  function selectBook(id) {
    bookTo(id);
    sheetTo("");
    fail("");
  }
  function put(b) {
    return save({ ...w, books: w.books.map((v) => (v.id === b.id ? b : v)) });
  }
  function patch(fields) {
    return put({
      ...book,
      sheets: book.sheets.map((s) =>
        s.id === sheet.id ? { ...sheet, ...fields } : s,
      ),
    });
  }
  function create(e) {
    e.preventDefault();
    const f = new FormData(e.target),
      name = f.get("name").trim();
    if (
      !name ||
      /[\\/:?*\[\]]/.test(name) ||
      name.startsWith("'") ||
      name.endsWith("'") ||
      name.toLowerCase() === "history"
    )
      return fail("Choose a simple name without special characters.");
    if (
      (modal === "New workbook" ? w.books : book.sheets).some(
        (s) => s.name.toLowerCase() === name.toLowerCase(),
      )
    )
      return fail("Name already in use.");
    if (modal === "New workbook") {
      if (f.has("snapshot") && filtered.length > 998)
        return fail("Narrow the ledger to 998 visible rows or fewer.");
      const next = newBook(name, f.has("snapshot") ? filtered : []);
      if (!save({ ...w, books: [...w.books, next] })) return;
      selectBook(next.id);
    } else {
      const next = freshSheet(name);
      if (!put({ ...book, sheets: [...book.sheets, next] })) return;
      sheetTo(next.id);
    }
    open("");
    fail("");
  }
  return (
    <section className="bookRoom">
      <header className="line wrap">
        {book && (
          <select
            aria-label="Workbook"
            value={book.id}
            onChange={(e) => selectBook(e.target.value)}
          >
            {w.books.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        )}
        <button className="primary" onClick={() => open("New workbook")}>
          <Plus />
          New workbook
        </button>
        {book && (
          <>
            <Icon
              icon={Undo2}
              label="Undo workbook edit"
              disabled={!past.length}
              onClick={undo}
            />
            <Icon
              icon={Redo2}
              label="Redo workbook edit"
              disabled={!future.length}
              onClick={redo}
            />
            <div className="spacer" />
            <button
              className="outline"
              title="Exports calculated values on every sheet"
              onClick={async () => {
                try {
                  downloadBlob(
                    new Blob([await exportBook(book)]),
                    book.name + ".xlsx",
                  );
                } catch {
                  fail("Could not export workbook.");
                }
              }}
            >
              <Download />
              Export values
            </button>
            <Icon
              icon={Trash2}
              label="Delete workbook"
              onClick={() => {
                if (confirm("Delete " + book.name + " and all its sheets?"))
                  save({ ...w, books: w.books.filter((b) => b !== book) });
              }}
            />
          </>
        )}
      </header>
      {!book ? (
        <div className="bookEmpty">
          <Sheet />
          <h2>Start a workbook</h2>
          <p>
            Plan a trip, build a budget or explore a copy of the visible
            transactions. Workbook changes stay separate from the ledger.
          </p>
          <button className="outline" onClick={() => open("New workbook")}>
            Create your first workbook
          </button>
        </div>
      ) : (
        <>
          <div className="line wrap sheetTabs">
            {book.sheets.map((s) => (
              <button
                className={s.id === sheet.id ? "active" : ""}
                key={s.id}
                onClick={() => sheetTo(s.id)}
              >
                {s.name}
              </button>
            ))}
            <button onClick={() => open("New sheet")}>
              <Plus />
              New sheet
            </button>
            {book.sheets.length > 1 && (
              <Icon
                icon={Trash2}
                label="Remove sheet"
                onClick={() => {
                  if (confirm("Remove this sheet?"))
                    put({
                      ...book,
                      sheets: book.sheets.filter((s) => s !== sheet),
                    });
                }}
              />
            )}
          </div>
          <Grid key={sheet.id} {...{ sheet, patch }} />
        </>
      )}
      {error && !modal && <p role="alert">{error}</p>}
      {modal && (
        <Modal
          title={modal}
          close={() => {
            open("");
            fail("");
          }}
        >
          <form onSubmit={create}>
            <label>
              Name
              <input name="name" required maxLength={31} />
            </label>
            {modal === "New workbook" && (
              <label className="checkLine">
                <input
                  type="checkbox"
                  name="snapshot"
                  disabled={!filtered.length}
                />
                Copy visible transactions ({filtered.length})
              </label>
            )}
            {error && <small role="alert">{error}</small>}
            <button className="primary">Create</button>
          </form>
        </Modal>
      )}
    </section>
  );
}
function Grid({ sheet, patch }) {
  const cells = sheet.cells;
  const read = useMemo(() => evaluator(cells), [cells]);
  const [active, select] = useState("A1"),
    [draft, write] = useState(null),
    [count, expand] = useState(35),
    [cols, widen] = useState(9),
    [error, fail] = useState("");
  const grid = useRef(),
    drag = useRef(null),
    input = useRef();
  const rows = Math.max(count, ...Object.keys(cells).map((k) => +k.slice(1)));
  const width = Math.max(
    cols,
    ...Object.keys(cells).map((k) => k.charCodeAt(0) - 64),
  );
  const keys = Array.from({ length: width }, (_, i) => column(i));
  function store(ref, text) {
    const next = { ...cells };
    if (text) next[ref] = text;
    else delete next[ref];
    if (patch({ cells: next })) write(null);
  }
  function focus(ref) {
    select(ref);
    write(null);
    fail("");
    grid.current.querySelector('[data-cell="' + ref + '"]')?.focus();
  }
  function paste(e, ref) {
    const raw = e.clipboardData.getData("text");
    if (!/[\t\n]/.test(raw) && e.target === input.current) return;
    e.stopPropagation();
    e.preventDefault();
    const next = { ...cells };
    const lines = raw.replaceAll("\r", "").replace(/\n$/, "").split("\n");
    if (lines.length > 999) return fail("Paste at most 999 rows.");
    for (const [n, line] of lines.entries()) {
      const start = ref.charCodeAt(0) - 65,
        row = +ref.slice(1) + n,
        parts = line.split("\t");
      if (start + parts.length > 26 || row > 999)
        return fail("Paste must fit in A1 to Z999.");
      for (const [j, v] of parts.entries()) {
        const key = column(start + j) + row;
        if (v) next[key] = v;
        else delete next[key];
      }
    }
    if (patch({ cells: next })) {
      fail("");
      write(null);
    }
  }
  return (
    <>
      <div className="bookFormula line wrap">
        <b>{active}</b>
        <span>ƒx</span>
        <input
          ref={input}
          spellCheck={false}
          aria-label="Cell formula"
          placeholder="Type a value or =SUM(B2:B10)"
          value={draft ?? cells[active] ?? ""}
          list="cellFunctions"
          onChange={(e) => write(e.target.value)}
          onPaste={(e) => paste(e, active)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              e.target.blur();
              focus(active);
            }
            if (e.key === "Escape") {
              e.target.dataset.cancel = "yes";
              write(null);
              grid.current
                .querySelector('[data-cell="' + active + '"]')
                ?.focus();
            }
          }}
          onBlur={(e) => {
            if (e.target.dataset.cancel) {
              delete e.target.dataset.cancel;
              return;
            }
            if (draft !== null && draft !== cells[active]) store(active, draft);
            else write(null);
          }}
        />
        <datalist id="cellFunctions">
          {examples.map((f) => (
            <option key={f}>{f}</option>
          ))}
        </datalist>
        <button
          className="outline"
          onClick={() => {
            const end = +active.slice(1) + 1;
            if (end <= 999) {
              patch({ cells: fillDown(cells, active, end) });
              select(active[0] + end);
            }
          }}
        >
          <ArrowDown />
          Fill down
        </button>
        <label className="line">
          Highlight ≥
          <input
            type="number"
            aria-label="Highlight at"
            min="0"
            key={sheet.threshold}
            placeholder="Off"
            defaultValue={sheet.threshold || ""}
            onBlur={(e) => {
              const value = Number(e.target.value);
              if (
                Number.isSafeInteger(value) &&
                value >= 0 &&
                value !== sheet.threshold
              )
                patch({ threshold: value });
            }}
          />
        </label>
      </div>
      {error && <small role="alert">{error}</small>}
      <div className="bookGrid" ref={grid}>
        <table>
          <thead>
            <tr>
              <th />
              {keys.map((k) => (
                <th key={k}>{k}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: rows }, (_, i) => (
              <tr key={i}>
                <th>{i + 1}</th>
                {keys.map((k, col) => {
                  const ref = k + (i + 1),
                    value = read(ref),
                    number = typeof value === "number";
                  return (
                    <td
                      key={k}
                      data-cell={ref}
                      aria-label={"Cell " + ref}
                      tabIndex={active === ref ? 0 : -1}
                      className={
                        (active === ref ? "selected " : "") +
                        (number ? "number " : "") +
                        (sheet.threshold && number && value >= sheet.threshold
                          ? "hot"
                          : "")
                      }
                      onPaste={(e) => paste(e, ref)}
                      onCopy={(e) => {
                        e.preventDefault();
                        e.clipboardData.setData("text/plain", cells[ref] || "");
                      }}
                      onFocus={() => {
                        select(ref);
                        write(null);
                      }}
                      onClick={() => focus(ref)}
                      onDoubleClick={() => {
                        input.current.focus();
                        input.current.select();
                      }}
                      onKeyDown={(e) => {
                        if (e.ctrlKey || e.metaKey || e.altKey) return;
                        const d = {
                          ArrowDown: [0, 1],
                          ArrowUp: [0, -1],
                          ArrowLeft: [-1, 0],
                          ArrowRight: [1, 0],
                        }[e.key];
                        if (d) {
                          e.preventDefault();
                          focus(
                            column(
                              Math.min(width - 1, Math.max(0, col + d[0])),
                            ) + Math.min(rows, Math.max(1, i + 1 + d[1])),
                          );
                        } else if (["Backspace", "Delete"].includes(e.key))
                          store(ref, "");
                        else if (e.key === "Enter" || e.key === "F2") {
                          e.preventDefault();
                          input.current.focus();
                          input.current.select();
                        } else if (e.key.length === 1) {
                          e.preventDefault();
                          write(e.key);
                          input.current.focus();
                        }
                      }}
                      onDragOver={(e) => {
                        if (drag.current?.[0] === k) e.preventDefault();
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        const source = drag.current;
                        if (source?.[0] === k && i + 1 > +source.slice(1))
                          patch({ cells: fillDown(cells, source, i + 1) });
                        drag.current = null;
                      }}
                    >
                      <span>{value}</span>
                      {active === ref && (
                        <div
                          className="fillHandle"
                          draggable
                          title="Drag down to fill"
                          onDragStart={(e) => {
                            drag.current = ref;
                            e.dataTransfer.setData(
                              "text/plain",
                              cells[ref] || "",
                            );
                          }}
                          onDragEnd={() => (drag.current = null)}
                        />
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="line wrap">
        <button
          disabled={rows >= 999}
          onClick={() => expand(Math.min(999, rows + 25))}
        >
          + 25 rows
        </button>
        <button disabled={width >= 26} onClick={() => widen(width + 1)}>
          + Column
        </button>
        <small>
          Double-click to edit · Drag the corner to fill · Copy and paste cells
        </small>
      </div>
      <details>
        <summary>Supported formulas</summary>
        <p>
          Use rectangular ranges on this sheet. Exports contain values. Enter 0
          to turn off highlighting.
        </p>
        {examples.map((f) => (
          <p key={f}>
            <code>{f}</code>
          </p>
        ))}
      </details>
    </>
  );
}
