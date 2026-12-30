import { Rich } from "./rich";
import { Attachments } from "./privateMedia";
import { Recovery, Memories, PrivateExport, NewNote } from "./privateTools";
import { dayOf, notebookOf, onDate } from "./diaryTools";
import {
  Paperclip,
  Plus,
  CalendarHeart,
  Shield,
  FileLock2,
  NotebookPen,
} from "lucide-react";
import "./private.css";
import React, { useEffect, useRef, useState } from "react";
import {
  BookOpen,
  PenLine,
  LockKeyhole,
  Star,
  Search,
  Tag,
  Maximize2,
  Minimize2,
  ArrowRight,
  Lightbulb,
  ShieldCheck,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Bold,
  Italic,
  Heading2,
  List,
  Quote,
  RefreshCw,
  PanelRight,
  CalendarDays,
  LayoutTemplate,
  X,
  Undo2,
  KeyRound,
} from "lucide-react";
import { key, date, fmt, month, add, days, monday } from "./model";
import { Icon, Modal, Select } from "./ui";
import {
  blankEntry,
  hasEntry,
  matchesDiary,
  words,
  templates,
  prompts,
} from "./diaryTools";
import { Landscape } from "./landscape";
import { verifiedSeal, rotateVault } from "./crypto";
import "./writing.css";
import { moods } from "./diaryTools";
import { Reflection } from "./reflection";
import { ChartNoAxesColumn } from "lucide-react";
function Preview({ text }) {
  const lines = text.split("\n");
  return (
    <div className="readPage" aria-label="Reading view">
      {lines.map((line, i) => {
        const type = /^## /.test(line)
          ? "h2"
          : /^> /.test(line)
            ? "blockquote"
            : /^[-*] /.test(line)
              ? "li"
              : "p";
        const body = line.replace(/^(##|>|-|\*) /, "");
        const inline = body
          .split(/(\*\*[^*]+\*\*|_[^_]+_)/g)
          .map((part, j) =>
            j % 2 === 0 ? (
              part
            ) : part.startsWith("**") ? (
              <strong key={j}>{part.slice(2, -2)}</strong>
            ) : (
              <em key={j}>{part.slice(1, -1)}</em>
            ),
          );
        return React.createElement(type, { key: i }, body ? inline : <br />);
      })}
    </div>
  );
}
function History({
  entries,
  day,
  choose,
  close,
  active,
  books,
  book,
  setBook,
}) {
  const [q, search] = useState(""),
    [favorite, toggle] = useState(false);
  const [cursor, page] = useState(date(day));
  useEffect(() => page(date(day)), [day]);
  const start = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
  const dates = days(monday(start), 42);
  const list = matchesDiary(entries, q, favorite);
  return (
    <section className="history">
      <header>
        <h3>Entries</h3>
        <Icon icon={X} label="Hide entries" onClick={close} />
      </header>
      <select
        aria-label="Filter notebooks"
        value={book}
        onChange={(e) => setBook(e.target.value)}
      >
        <option value="">All notebooks</option>
        {books.map((b) => (
          <option key={b}>{b}</option>
        ))}
      </select>
      <div className="line">
        <label className="searchBox">
          <Search />
          <input
            type="search"
            aria-label="Search private entries"
            autoComplete="off"
            spellCheck={false}
            placeholder="Search or #tag"
            value={q}
            onChange={(e) => search(e.target.value)}
          />
        </label>
        <button
          className={favorite ? "marked" : ""}
          aria-label="Favorite entries"
          aria-pressed={favorite}
          onClick={() => toggle(!favorite)}
        >
          <Star fill={favorite ? "currentColor" : "none"} />
        </button>
      </div>
      {!q && !favorite && (
        <div className="mini">
          <header>
            <b>{fmt(cursor, { month: "long", year: "numeric" })}</b>
            <div className="line arrows">
              <Icon
                icon={ChevronLeft}
                label="Previous month"
                onClick={() => page(month(cursor, -1))}
              />
              <Icon
                icon={ChevronRight}
                label="Next month"
                onClick={() => page(month(cursor, 1))}
              />
            </div>
          </header>
          <div className="weeks">
            {Array.from("MTWTFSS", (c, i) => (
              <small key={i}>{c}</small>
            ))}
            {dates
              .slice(0, dates[35].getMonth() === start.getMonth() ? 42 : 35)
              .map((d) => (
                <button
                  key={key(d)}
                  aria-label={"Entry " + key(d)}
                  className={
                    (day === key(d)
                      ? "chosen"
                      : d.getMonth() !== start.getMonth()
                        ? "faded"
                        : "") +
                    (onDate(entries, key(d)).length ? " recorded" : "")
                  }
                  onClick={() => choose(onDate(entries, key(d))[0] || key(d))}
                >
                  {d.getDate()}
                </button>
              ))}
          </div>
        </div>
      )}
      <div className="eyebrow">
        {q || favorite ? "Matches" : "Dates written"} · {list.length}
      </div>
      <div className="entryList">
        {list.map((d) => {
          const entry = entries[d];
          return (
            <button
              key={d}
              onClick={() => choose(d)}
              className={active === d ? "active" : ""}
            >
              <small>
                {fmt(date(dayOf(d)), {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                })}
                {entry.time && " · " + entry.time}{" "}
                {entry.favorite && <Star fill="currentColor" />}
              </small>
              <b>
                {entry.title ||
                  entry.text.split("\n")[0].replace(/^## /, "") ||
                  entry.mood}
              </b>
              <small>
                {notebookOf(entry)}
                {entry.media?.length
                  ? " · " + entry.media.length + " files"
                  : ""}
              </small>
            </button>
          );
        })}
        {!list.length && (
          <p>
            {q || favorite
              ? "No matching entries."
              : "Saved days will appear here."}
          </p>
        )}
      </div>
    </section>
  );
}
function PasswordForm({ session, close, store, lock }) {
  const [error, fail] = useState(""),
    [busy, wait] = useState(false);
  const active = useRef(true);
  useEffect(
    () => () => {
      active.current = false;
    },
    [],
  );
  async function rotate(e) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const old = data.get("old"),
      next = data.get("new");
    if (data.get("confirm") !== next) return fail("New passwords must match.");
    if (old === next) return fail("Choose a different password.");
    wait(true);
    fail("");
    const prior = session.record;
    try {
      const record = await rotateVault(prior, old, next);
      if (!active.current) return;
      if (localStorage.getItem(store) !== JSON.stringify(prior)) throw Error();
      localStorage.setItem(store, JSON.stringify(record));
      const hint = String(data.get("hint") || "").trim();
      if (hint) localStorage.setItem(store + "-hint", hint);
      else localStorage.removeItem(store + "-hint");
      localStorage.removeItem("journal-consent");
      lock();
    } catch {
      fail(
        "Could not change the password. Check your current password and storage. Your original journal is unchanged.",
      );
    } finally {
      wait(false);
    }
  }
  return (
    <Modal title="Change password" close={close}>
      <form onSubmit={rotate}>
        <p>
          After saving, unlock with your new password. Older exported backups
          still use the password they were created with. Generate a fresh
          recovery key after changing your password.
        </p>
        <label>
          Current password
          <input
            type="password"
            name="old"
            required
            autoComplete="current-password"
          />
        </label>
        <label>
          New password
          <input
            type="password"
            name="new"
            minLength={1}
            required
            autoComplete="new-password"
          />
        </label>
        <label>
          Confirm new password
          <input
            type="password"
            name="confirm"
            minLength={1}
            required
            autoComplete="new-password"
          />
        </label>
        <label>
          Password hint (optional)
          <input
            type="text"
            name="hint"
            maxLength={120}
            defaultValue={localStorage.getItem(store + "-hint") || ""}
            autoComplete="off"
            placeholder="Optional reminder"
          />
        </label>
        {error && <strong role="alert">{error}</strong>}
        <button className="primary" disabled={busy}>
          {busy ? "Verifying…" : "Save password and lock"}
        </button>
      </form>
    </Modal>
  );
}
export function Diary({ session, lock, store, onBack }) {
  const [active, setDay] = useState(() => {
      const stamp = key(new Date());
      return session.entries[stamp]
        ? stamp
        : onDate(session.entries, stamp)[0] || stamp;
    }),
    [book, setBook] = useState(""),
    [rich, toggleRich] = useState(false),
    [entries, change] = useState(session.entries);
  const [status, message] = useState("Unlocked"),
    [reading, read] = useState(false),
    [focus, immerse] = useState(false);
  const [history, browse] = useState(innerWidth >= 1060),
    [modal, dialog] = useState(""),
    [removed, undo] = useState(null);
  const [prompt, cycle] = useState(new Date().getDay()),
    [font, style] = useState("Serif");
  const chain = useRef(Promise.resolve()),
    revision = useRef(0),
    area = useRef();
  const day = dayOf(active);
  const books = [
    ...new Set([
      "Personal",
      "Gratitude",
      "Dreams",
      ...Object.values(entries).map(notebookOf),
    ]),
  ];
  const visible = book
    ? Object.fromEntries(
        Object.entries(entries).filter(([, e]) => notebookOf(e) === book),
      )
    : entries;
  const same = onDate(entries, day);
  const item = entries[active] || blankEntry(),
    dateObj = date(day);
  const saveError = status.startsWith("Save failed");
  function save(next) {
    change(next);
    const id = ++revision.current;
    message("Saving…");
    chain.current = chain.current
      .then(async () => {
        if (id !== revision.current) return;
        const encrypted = await verifiedSeal(session.key, next);
        if (localStorage.getItem(store) !== JSON.stringify(session.record))
          throw Error();
        const record = { ...session.record, ...encrypted };
        localStorage.setItem(store, JSON.stringify(record));
        session.record = record;
        if (id === revision.current) message("Saved · Encrypted");
      })
      .catch(() => {
        if (id === revision.current)
          message("Save failed. Keep this window open and check storage.");
      });
  }
  function edit(patch) {
    const next = { ...entries, [active]: { ...item, ...patch } };
    if (!entries[active] && book && !patch.notebook)
      next[active].notebook = book;
    if (!hasEntry(next[active])) delete next[active];
    undo(null);
    save(next);
  }
  function create(stamp, notebook, title) {
    const id = entries[stamp] ? stamp + "~" + crypto.randomUUID() : stamp;
    const time = new Date().toTimeString().slice(0, 5);
    save({ ...entries, [id]: { ...blankEntry(), notebook, title, time } });
    setBook("");
    setDay(id);
    read(false);
    undo(null);
    dialog("");
    toggleRich(false);
    if (innerWidth < 1060) browse(false);
  }
  function choose(d) {
    if (!d) return;
    const dest = visible[d] ? d : onDate(visible, dayOf(d))[0] || d;
    setDay(
      !visible[dest] && entries[dest]
        ? dayOf(dest) + "~" + crypto.randomUUID()
        : dest,
    );
    toggleRich(false);
    read(false);
    undo(null);
    if (innerWidth < 1060) browse(false);
  }
  function remove() {
    const next = { ...entries };
    toggleRich(false);
    undo(item);
    delete next[active];
    save(next);
    read(false);
    dialog("");
  }
  function format(mark, wrap = false) {
    const field = area.current;
    const a = field.selectionStart,
      b = field.selectionEnd;
    const before = item.text.slice(0, a),
      after = item.text.slice(b);
    const snippet = item.text.slice(a, b) || (wrap ? "text" : "");
    const prefix =
      (!wrap && before && !before.endsWith("\n") ? "\n" : "") + mark;
    edit({ text: before + prefix + snippet + (wrap ? mark : "") + after });
    requestAnimationFrame(() => {
      field.focus();
      field.setSelectionRange(
        a + prefix.length,
        a + prefix.length + snippet.length,
      );
    });
  }
  function append(value) {
    edit({ text: (item.text ? item.text.trimEnd() + "\n\n" : "") + value });
    dialog("");
    toggleRich(false);
    read(false);
    requestAnimationFrame(() => {
      const field = area.current;
      if (field) {
        field.focus();
        field.setSelectionRange(field.value.length, field.value.length);
      }
    });
  }
  const count = words(item.text);
  useEffect(() => {
    const escape = (e) => {
      if (e.key === "Escape" && !modal) immerse(false);
    };
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [modal]);
  return (
    <section className={"notebook " + (focus ? "immersed" : "")}>
      <header className="noteHead">
        {onBack && (
          <button type="button" className="outline journalBackBtn" onClick={onBack}>
            <ChevronLeft />
            Back
          </button>
        )}
        <h1>Private journal</h1>
        <div className="spacer" />
        {!focus && (
          <>
            <Icon
              icon={CalendarHeart}
              label="Year in review"
              onClick={() => dialog("memories")}
            />
            <Icon
              icon={FileLock2}
              label="Private exports"
              disabled={status === "Saving…" || saveError}
              onClick={() => dialog("exports")}
            />
            <Icon
              icon={Shield}
              label="Recovery key"
              disabled={status === "Saving…" || saveError}
              onClick={() => dialog("recovery")}
            />
          </>
        )}
        <Icon
          icon={focus ? Minimize2 : Maximize2}
          label={focus ? "Exit focus mode" : "Focus mode"}
          onClick={() => immerse(!focus)}
        />
        {!focus && (
          <Icon
            icon={PanelRight}
            label="Toggle entry history"
            onClick={() => browse(!history)}
          />
        )}
        <Icon
          label="Private insights"
          icon={ChartNoAxesColumn}
          onClick={() => dialog("reflections")}
        />
        <Icon
          icon={KeyRound}
          label="Change password"
          disabled={status === "Saving…" || saveError}
          onClick={() => dialog("password")}
        />
        <button
          className="outline"
          disabled={status === "Saving…" || saveError}
          onClick={lock}
        >
          <LockKeyhole /> Lock journal
        </button>
      </header>
      <div className="noteLayout">
        <div className="writing">
          <div className="paper notepadFull">
            {!focus && (
              <div className="journalBar line wrap">
                <NotebookPen />
                <select
                  aria-label="Notebook"
                  value={notebookOf(item)}
                  onChange={(e) => {
                    setBook("");
                    edit({ notebook: e.target.value });
                  }}
                >
                  {books.map((b) => (
                    <option key={b}>{b}</option>
                  ))}
                </select>
                {(same.length > 1 ||
                  (same.length === 1 && !entries[active])) && (
                  <select
                    aria-label="Entries on this date"
                    value={active}
                    onChange={(e) => {
                      setBook("");
                      setDay(e.target.value);
                      undo(null);
                      read(false);
                      toggleRich(false);
                    }}
                  >
                    {!entries[active] && (
                      <option value={active}>New entry</option>
                    )}
                    {same.map((id, i) => (
                      <option value={id} key={id}>
                        {entries[id].title ||
                          entries[id].time ||
                          "Entry " + (i + 1)}
                      </option>
                    ))}
                  </select>
                )}
                <div className="spacer" />
                <button className="primary" onClick={() => dialog("newNote")}>
                  <Plus />
                  New entry
                </button>
              </div>
            )}
            <div className="line wrap noteDate">
              <Icon
                icon={ChevronLeft}
                label="Previous entry day"
                onClick={() => choose(key(add(dateObj, -1)))}
              />
              <label className="datePicker">
                <CalendarDays />
                {fmt(dateObj, {
                  weekday: "long",
                  month: "long",
                  day: "numeric",
                  year: "numeric",
                })}
                <input
                  type="date"
                  aria-label="Entry date"
                  value={day}
                  onClick={(e) => e.target.showPicker?.()}
                  onChange={(e) => choose(e.target.value)}
                />
              </label>
              <Icon
                icon={ChevronRight}
                label="Next entry day"
                onClick={() => choose(key(add(dateObj, 1)))}
              />
              {day !== key(new Date()) && (
                <button onClick={() => choose(key(new Date()))}>Today</button>
              )}
              <div className="spacer" />
              <button
                className={item.favorite ? "marked" : ""}
                aria-label="Favorite entry"
                aria-pressed={!!item.favorite}
                onClick={() => edit({ favorite: !item.favorite })}
              >
                <Star fill={item.favorite ? "currentColor" : "none"} />
              </button>
              <Icon
                icon={Trash2}
                label="Delete entry"
                disabled={!entries[active]}
                onClick={() => dialog("delete")}
              />
            </div>
            <input
              className="noteTitle"
              aria-label="Entry title"
              autoComplete="off"
              spellCheck={false}
              placeholder="Give today a title"
              value={item.title || ""}
              onChange={(e) => edit({ title: e.target.value })}
              maxLength={180}
            />
            <div className="line noteMeta">
              <Select
                aria-label="Mood"
                options={moods}
                value={item.mood}
                onChange={(e) => edit({ mood: e.target.value })}
              />
              <select
                aria-label="Emotion"
                value={item.emotion || ""}
                onChange={(e) => edit({ emotion: e.target.value })}
              >
                <option value="">Feeling</option>
                {[
                  "Calm",
                  "Grateful",
                  "Hopeful",
                  "Joyful",
                  "Proud",
                  "Anxious",
                  "Sad",
                  "Angry",
                  "Tired",
                  "Lonely",
                ].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
              <label className="searchBox">
                <Tag />
                <input
                  value={item.tags || ""}
                  aria-label="Tags"
                  placeholder="Tags, separated by commas"
                  spellCheck={false}
                  autoComplete="off"
                  onChange={(e) => edit({ tags: e.target.value })}
                />
              </label>
            </div>
            <div className="line wrap typeBar">
              {!reading && !rich && (
                <>
                  <Icon
                    icon={Bold}
                    label="Bold"
                    onClick={() => format("**", true)}
                  />
                  <Icon
                    icon={Italic}
                    label="Italic"
                    onClick={() => format("_", true)}
                  />
                  <Icon
                    icon={Heading2}
                    label="Heading"
                    onClick={() => format("## ")}
                  />
                  <Icon
                    icon={List}
                    label="Bullet"
                    onClick={() => format("- ")}
                  />
                  <Icon
                    icon={Quote}
                    label="Quote"
                    onClick={() => format("> ")}
                  />
                  <Icon
                    icon={LayoutTemplate}
                    label="Entry templates"
                    onClick={() => dialog("templates")}
                  />
                </>
              )}
              {!reading && (
                <button aria-pressed={rich} onClick={() => toggleRich(!rich)}>
                  {rich ? "Plain text" : "Rich text"}
                </button>
              )}
              <button
                aria-label="Private attachments"
                onClick={() => dialog("attachments")}
              >
                <Paperclip />
                {item.media?.length || ""}
              </button>
              <div className="spacer" />
              <Select
                aria-label="Writing font"
                value={font}
                onChange={(e) => style(e.target.value)}
                options={["Serif", "Sans", "Mono"]}
              />
              <button onClick={() => read(!reading)}>
                {reading ? (
                  <>
                    <PenLine />
                    Write
                  </>
                ) : (
                  <>
                    <BookOpen />
                    Read
                  </>
                )}
              </button>
            </div>
            <div className={"journalText " + font}>
              {reading ? (
                <Preview text={item.text} />
              ) : rich ? (
                <Rich
                  key={active}
                  text={item.text}
                  change={(text) => edit({ text })}
                />
              ) : (
                <textarea
                  ref={area}
                  key={active}
                  aria-label="Diary entry"
                  value={item.text}
                  placeholder="How was your day?"
                  spellCheck={false}
                  autoComplete="off"
                  onChange={(e) => edit({ text: e.target.value })}
                />
              )}
            </div>
            <div className="line wrap saved">
              <small role="status">
                <ShieldCheck />
                {status}
              </small>
              {saveError && (
                <button onClick={() => save(entries)}>Retry</button>
              )}
              {removed && (
                <button
                  onClick={() => {
                    save({ ...entries, [active]: removed });
                    undo(null);
                  }}
                >
                  <Undo2 />
                  Undo deletion
                </button>
              )}
              <div className="spacer" />
              <small>
                {count} {count === 1 ? "word" : "words"}
              </small>
            </div>
          </div>
        </div>
        {history && !focus && (
          <History
            entries={visible}
            {...{ day, choose, active, books, book, setBook }}
            close={() => browse(false)}
          />
        )}
      </div>
      {modal === "newNote" && (
        <NewNote
          day={day}
          books={books}
          book={book || notebookOf(item)}
          close={() => dialog("")}
          add={create}
        />
      )}
      {modal === "attachments" && (
        <Attachments {...{ entries, item, edit }} close={() => dialog("")} />
      )}
      {modal === "memories" && (
        <Memories
          entries={visible}
          {...{ day, choose }}
          close={() => dialog("")}
        />
      )}
      {modal === "exports" && (
        <PrivateExport {...{ entries, day, store }} close={() => dialog("")} />
      )}
      {modal === "recovery" && (
        <Recovery {...{ session, store }} close={() => dialog("")} />
      )}
      {modal === "reflections" && (
        <Reflection
          entries={visible}
          {...{ day, choose, lock }}
          saving={status === "Saving…" || saveError}
          close={() => dialog("")}
        />
      )}
      {modal === "templates" && (
        <Modal title="Entry templates" close={() => dialog("")}>
          <div className="gapForm">
            <p>Add a few prompts after your current text.</p>
            {Object.entries(templates).map(([name, text]) => (
              <button
                className="example"
                key={name}
                onClick={() => append(text)}
              >
                <LayoutTemplate />
                {name}
                <ArrowRight />
              </button>
            ))}
          </div>
        </Modal>
      )}
      {modal === "delete" && (
        <Modal title="Delete this entry?" close={() => dialog("")}>
          <div className="gapForm">
            <p>
              This removes only this entry, its attachments, tags and mood for{" "}
              {dateObj.toDateString()}.
            </p>
            <button className="primary" onClick={remove}>
              {same.length > 1 ? "Delete selected entry" : "Delete this day"}
            </button>
          </div>
        </Modal>
      )}
      {modal === "password" && (
        <PasswordForm
          session={session}
          store={store}
          lock={lock}
          close={() => dialog("")}
        />
      )}
    </section>
  );
}
