import React, { useState, useEffect, useRef } from "react";
import { Modal, Icon } from "./ui";
import { issueRecovery, recoverJournal } from "./crypto";
import { dayOf, yearReport, notebookOf } from "./diaryTools";
import { key, date, fmt } from "./model";
import {
  ArrowRight,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  KeyRound,
  Download,
  CalendarHeart,
  Star,
  FileLock2,
} from "lucide-react";

function download(blob, name) {
  const link = document.createElement("a");
  link.download = name;
  link.href = URL.createObjectURL(blob);
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}
function useAlive() {
  const alive = useRef(true);
  useEffect(
    () => () => {
      alive.current = false;
    },
    [],
  );
  return alive;
}
export function Recovery({ store, session, close, lock, backup }) {
  const [busy, wait] = useState(false),
    [error, fail] = useState(""),
    [code, reveal] = useState("");
  const alive = useAlive();
  async function submit(e) {
    e.preventDefault();
    const f = new FormData(e.target);
    const original = localStorage.getItem(store);
    wait(true);
    fail("");
    try {
      if (session) {
        const prior = session.record;
        if (original !== JSON.stringify(prior)) throw Error();
        const result = await issueRecovery(prior, f.get("password"));
        if (!alive.current) return;
        if (localStorage.getItem(store) !== original) throw Error();
        localStorage.setItem(store, JSON.stringify(result.record));
        session.key = result.key;
        session.record = result.record;
        reveal(result.code);
      } else {
        if (f.get("next") !== f.get("confirm"))
          return fail("Passwords must match.");
        const record = await recoverJournal(
          backup || JSON.parse(original),
          f.get("code"),
          f.get("next"),
        );
        if (!alive.current) return;
        if (
          backup &&
          original &&
          !confirm("Replace the local journal with this recovered backup?")
        )
          return;
        if (localStorage.getItem(store) !== original) throw Error();
        localStorage.setItem(store, JSON.stringify(record));
        localStorage.removeItem("journal-consent");
        lock();
        close();
      }
    } catch {
      fail(
        "Could not verify the credentials or write the journal. Nothing was replaced.",
      );
    } finally {
      wait(false);
    }
  }
  return (
    <Modal title={session ? "Recovery key" : "Recover journal"} close={close}>
      {code ? (
        <div className="assetStack">
          <ShieldCheck />
          <p>
            Keep this code separate from your backups. Anyone with it can unlock
            this journal. It is shown once.
          </p>
          <code className="recoveryText">{code}</code>
          <p>
            Create a fresh encrypted backup after closing. Older backups still
            need their original credentials.
          </p>
          {window.unified?.consent && (
            <>
              <label className="checkLine">
                <input
                  type="checkbox"
                  defaultChecked={
                    localStorage.getItem("journal-consent") === "on"
                  }
                  onChange={(e) =>
                    localStorage.setItem(
                      "journal-consent",
                      e.target.checked ? "on" : "off",
                    )
                  }
                />
                Ask for Windows Hello before password entry
              </label>
              <small>
                Experimental local prompt only. It does not protect backup files
                or bind encryption to your device. If Windows cannot verify you,
                you will need this recovery key or a backup.
              </small>
            </>
          )}
          <button className="primary" onClick={close}>
            I stored my recovery key
          </button>
        </div>
      ) : (
        <form onSubmit={submit}>
          {session ? (
            <>
              <p>
                Generate an alternative unlock code for this journal. Replacing
                it or rotating the password invalidates the current code for new
                saves.
              </p>
              <label>
                Current password
                <input
                  type="password"
                  name="password"
                  autoComplete="off"
                  required
                />
              </label>
            </>
          ) : (
            <>
              <p>
                Set a new password. After recovery, generate another recovery
                key.
              </p>
              <label>
                Recovery code
                <input
                  type="password"
                  name="code"
                  required
                  autoComplete="off"
                />
              </label>
              <label>
                New password
                <input
                  name="next"
                  type="password"
                  minLength={12}
                  autoComplete="new-password"
                  required
                />
              </label>
              <label>
                Confirm new password
                <input
                  name="confirm"
                  type="password"
                  minLength={12}
                  autoComplete="new-password"
                  required
                />
              </label>
            </>
          )}
          {error && <small role="alert">{error}</small>}
          <button className="primary" disabled={busy}>
            {busy
              ? "Verifying…"
              : session
                ? "Generate recovery key"
                : "Reset journal password"}
          </button>
        </form>
      )}
    </Modal>
  );
}

export function PrivateExport({ entries, store, close, day }) {
  const [busy, wait] = useState(false),
    [error, fail] = useState("");
  const alive = useAlive();
  async function generate(e) {
    e.preventDefault();
    const f = new FormData(e.target);
    const pw = f.get("password");
    if (pw !== f.get("confirm")) return fail("Passwords do not match.");
    if (!/^[ -~]{12,96}$/.test(pw))
      return fail(
        "Use 12–96 printable English characters for PDF compatibility.",
      );
    const list = Object.keys(entries)
      .filter(
        (id) =>
          id.slice(0, 10) >= f.get("from") && id.slice(0, 10) <= f.get("to"),
      )
      .sort();
    if (!list.length) return fail("No entries in that range.");
    wait(true);
    fail("");
    try {
      const module =
        await import("../node_modules/pdfkit/js/pdfkit.standalone.js");
      const PDF = module.default || window.PDFDocument;
      if (!alive.current) return;
      const doc = new PDF({
        size: "A4",
        margin: 56,
        userPassword: pw,
        ownerPassword: crypto.randomUUID(),
        pdfVersion: "1.7ext3",
        info: { Title: "Private journal" },
      });
      const chunks = [];
      doc.on("data", (chunk) => chunks.push(chunk));
      const ready = new Promise((resolve, reject) => {
        doc.on("end", resolve);
        doc.on("error", reject);
      });
      for (const [i, id] of list.entries()) {
        if (i) doc.addPage();
        const item = entries[id];
        doc
          .font("Helvetica")
          .fontSize(11)
          .fillColor("#5545a7")
          .text(
            dayOf(id) +
              "   /   " +
              notebookOf(item) +
              "   /   " +
              (item.time || ""),
          );
        doc
          .moveDown()
          .font("Times-Bold")
          .fontSize(25)
          .fillColor("#19243d")
          .text(item.title || "Journal entry");
        doc
          .moveDown(0.4)
          .font("Helvetica")
          .fontSize(11)
          .fillColor("#626680")
          .text(
            [item.mood, item.emotion, item.tags]
              .filter(Boolean)
              .join("   /   "),
          );
        doc
          .moveDown(1.5)
          .font("Times-Roman")
          .fontSize(14)
          .fillColor("#283041")
          .text(item.text, { lineGap: 5 });
      }
      doc.end();
      await ready;
      const blob = new Blob(chunks, { type: "application/pdf" });
      if (!/\/Encrypt\s/.test(await blob.slice(-4096).text())) throw Error();
      if (alive.current) {
        download(blob, "Private-journal.pdf");
        close();
      }
    } catch {
      fail("Unable to create an encrypted PDF. Try a smaller date range.");
    } finally {
      wait(false);
    }
  }
  return (
    <Modal title="Private exports" close={close}>
      <form onSubmit={generate}>
        <button
          className="outline"
          type="button"
          onClick={() =>
            download(
              new Blob([localStorage.getItem(store)], {
                type: "application/json",
              }),
              "Journal-encrypted.json",
            )
          }
        >
          <Download />
          Full encrypted archive
        </button>
        <small>
          The archive includes notebooks and attachments. Use your journal
          password to restore it.
        </small>
        <h3>Protected PDF</h3>
        <small>
          Text and metadata only. Standard Latin fonts. Use the full archive for
          original scripts, emoji and media.
        </small>
        <div className="pair">
          <label>
            From
            <input
              name="from"
              type="date"
              required
              defaultValue={Object.keys(entries).sort()[0]?.slice(0, 10) || day}
            />
          </label>
          <label>
            Through
            <input
              name="to"
              type="date"
              required
              defaultValue={
                Object.keys(entries).sort().at(-1)?.slice(0, 10) || day
              }
            />
          </label>
        </div>
        <label>
          PDF password
          <input
            name="password"
            type="password"
            minLength={12}
            maxLength={96}
            autoComplete="new-password"
            required
          />
        </label>
        <label>
          Confirm PDF password
          <input
            name="confirm"
            type="password"
            minLength={12}
            maxLength={96}
            autoComplete="new-password"
            required
          />
        </label>
        {error && <small role="alert">{error}</small>}
        <button className="primary" disabled={busy}>
          <FileLock2 />
          {busy ? "Encrypting…" : "Export encrypted PDF"}
        </button>
      </form>
    </Modal>
  );
}
export function Memories({ entries, day, choose, close }) {
  const [year, move] = useState(+day.slice(0, 4));
  const stats = yearReport(entries, year),
    max = Math.max(1, ...stats.months);
  const same = Object.keys(entries)
    .filter((id) => id.slice(4, 10) === day.slice(4) && dayOf(id) < day)
    .sort()
    .reverse();
  const list = Object.keys(entries)
    .filter((id) => id.startsWith(year + "-") && entries[id].favorite)
    .sort()
    .reverse();
  function link(id) {
    const item = entries[id];
    return (
      <button
        className="memory"
        key={id}
        onClick={() => {
          choose(id);
          close();
        }}
      >
        <div>
          <small>
            {dayOf(id)} · {notebookOf(item)}
          </small>
          <b>{item.title || item.text.slice(0, 65) || item.mood}</b>
        </div>
        <ArrowRight />
      </button>
    );
  }
  return (
    <Modal title="Your year" close={close}>
      <div className="assetStack">
        <div className="line">
          <Icon
            icon={ChevronLeft}
            label="Earlier year"
            onClick={() => move(year - 1)}
          />
          <h2>{year}</h2>
          <Icon
            icon={ChevronRight}
            label="Later year"
            onClick={() => move(year + 1)}
          />
        </div>
        <div className="yearStory">
          <h2>
            {stats.count} {stats.count === 1 ? "entry" : "entries"}
          </h2>
          <small>
            {stats.days} days · {stats.words} words · {stats.stars} favorites
          </small>
          <div>
            {stats.months.map((n, i) => (
              <span key={i} title={n + " entries"}>
                <span style={{ height: Math.max(3, (72 * n) / max) }} />
                {"JFMAMJJASOND"[i]}
              </span>
            ))}
          </div>
        </div>
        <h3 className="line">
          <CalendarHeart />
          On this day · {fmt(date(day), { month: "short", day: "numeric" })}
        </h3>
        {same.length ? (
          same.map(link)
        ) : (
          <small>No entries on this date in previous years.</small>
        )}
        <h3 className="line">
          <Star />
          Favorite moments
        </h3>
        {list.length ? (
          list.map(link)
        ) : (
          <small>Star an entry to include it here.</small>
        )}
      </div>
    </Modal>
  );
}
export function NewNote({ day, books, book, close, add }) {
  return (
    <Modal title="New entry" close={close}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.target);
          add(
            f.get("date"),
            f.get("notebook").trim() || "Personal",
            f.get("title").trim(),
          );
        }}
      >
        <label>
          Notebook
          <input
            required
            name="notebook"
            list="privateBooks"
            maxLength="48"
            defaultValue={book}
            autoComplete="off"
            spellCheck={false}
          />
        </label>
        <datalist id="privateBooks">
          {books.map((v) => (
            <option key={v}>{v}</option>
          ))}
        </datalist>
        <small>
          Type a new name to create a notebook. Entries share your journal
          password.
        </small>
        <label>
          Write for
          <input type="date" name="date" required defaultValue={day} />
        </label>
        <label>
          Title (optional)
          <input
            name="title"
            maxLength="180"
            autoComplete="off"
            spellCheck={false}
          />
        </label>
        <button className="primary">
          <BookOpen />
          Start writing
        </button>
      </form>
    </Modal>
  );
}
