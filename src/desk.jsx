import React, { useState, useRef } from "react";
import {
  NotebookPen,
  Plus,
  Pin,
  PinOff,
  Search,
  Trash2,
  ArrowUpRight,
  ArchiveRestore,
  Link2,
  Unlink,
  Download,
  Upload,
  PenLine,
  FileText,
  ArrowLeft,
  Folder,
  CheckSquare,
  Eye,
  Copy,
  Bold,
  Italic,
  Heading2,
  Quote,
  ArrowRight,
  Expand,
  Shrink,
  Check,
  LockKeyhole,
} from "lucide-react";
import { Modal, Icon } from "./ui";
import {
  noteColors,
  templates,
  newNote,
  tagList,
  putNote,
  findNotes,
  purgeNote,
  taskLines,
  convertLines,
  exportMarkdown,
} from "./desk.js";
import { defaultStudio, availableQueue } from "./routines";
import { freshTask } from "./work";
import { projectInfo } from "./projects";
import { fmt } from "./model";
import "./desk.css";

const snippet = (n) =>
  n.body
    .replace(/[#*_>\[\]]/g, "")
    .trim()
    .slice(0, 120) || "Empty note";
const words = (t) => (t.trim() ? t.trim().split(/\s+/).length : 0);
const titleOf = (n) => n.title.trim() || "Untitled note";
const dateLabel = (t) =>
  fmt(new Date(t), { month: "short", day: "numeric", year: "numeric" });
function ColorPicker({ color, set }) {
  return (
    <div className="line wrap colorPicker">
      <small>Color</small>
      {noteColors.map((c) => (
        <button
          key={c}
          type="button"
          data-note={c}
          aria-label={c + " note"}
          title={c}
          aria-pressed={c === color}
          onClick={() => set(c)}
        >
          {c === color && <Check />}
        </button>
      ))}
    </div>
  );
}
export function CaptureNote({
  data,
  update,
  close,
  findRecord,
  existing,
  onEdit,
  folder,
  initialBody = "",
  initialTitle = "",
}) {
  const [color, paint] = useState(existing?.color || noteColors[0]),
    [kind, template] = useState("Blank"),
    [error, fail] = useState("");
  const folders = [
    ...new Set([
      "Inbox",
      ...(data.notes || []).filter((n) => !n.trashed).map((n) => n.folder),
    ]),
  ].sort();
  function submit(e) {
    e.preventDefault();
    const f = new FormData(e.target),
      title = f.get("title").trim();
    if (!title) return fail("Enter a title for this note.");
    const fields = {
      color,
      title,
      folder: f.get("folder").trim() || "Inbox",
      tags: f.get("tags").trim(),
      updated: Date.now(),
    };
    const draft = f.get("body") || "";
    const body = templates[kind] + draft;
    if (!existing && body.length > 100000)
      return fail("Use up to 100,000 characters including the template.");
    const note = existing
      ? { ...existing, ...fields }
      : newNote({ ...fields, body });
    if (!update({ notes: putNote(data.notes || [], note) })) return;
    close();
    if (existing) onEdit(note);
    if (!existing && e.nativeEvent.submitter?.name !== "stay")
      findRecord("Notes desk", note);
  }
  return (
    <Modal
      title={existing ? "Note details" : "New workspace note"}
      close={close}
    >
      <form onSubmit={submit}>
        <small className="noteWarning">
          Workspace notes are unencrypted and searchable. Use Journal for
          private writing.
        </small>
        <label>
          Note title
          <input
            name="title"
            required
            maxLength={160}
            defaultValue={existing?.title || initialTitle}
            placeholder="Give your idea a name"
          />
        </label>
        <div className="pair">
          <label>
            Folder
            <input
              name="folder"
              maxLength={60}
              list="noteFolders"
              defaultValue={existing?.folder || folder || "Inbox"}
            />
          </label>
          <datalist id="noteFolders">
            {folders.map((v) => (
              <option key={v}>{v}</option>
            ))}
          </datalist>
          <label>
            Note tags
            <input
              name="tags"
              maxLength={300}
              placeholder="design, study"
              defaultValue={existing?.tags}
            />
          </label>
        </div>
        {!existing && (
          <>
            {!initialBody && (
              <label>
                Template
                <select
                  aria-label="Template"
                  value={kind}
                  onChange={(e) => template(e.target.value)}
                >
                  {Object.keys(templates).map((k) => (
                    <option key={k}>{k}</option>
                  ))}
                </select>
              </label>
            )}
            <label>
              Quick capture
              <textarea
                name="body"
                maxLength={100000}
                defaultValue={initialBody}
                placeholder={
                  templates[kind] || "Start writing or open the full editor…"
                }
              />
            </label>
          </>
        )}
        <ColorPicker color={color} set={paint} />
        {error && <small role="alert">{error}</small>}
        <footer>
          {!existing && (
            <button name="stay" className="outline">
              Save here
            </button>
          )}
          <button className="primary">
            {existing ? "Save details" : "Save and open"}
          </button>
        </footer>
      </form>
    </Modal>
  );
}
function Reading({ note, save }) {
  function inline(raw) {
    return raw
      .split(/(\*\*[^*]+\*\*|_[^_]+_)/g)
      .map((s, i) =>
        s.startsWith("**") && s.endsWith("**") && s.length > 4 ? (
          <strong key={i}>{s.slice(2, -2)}</strong>
        ) : s.startsWith("_") && s.endsWith("_") && s.length > 2 ? (
          <em key={i}>{s.slice(1, -1)}</em>
        ) : (
          s
        ),
      );
  }
  return (
    <div className="noteReading">
      {note.body ? (
        note.body.split("\n").map((s, i) => {
          if (/^#{1,3} /.test(s))
            return <h2 key={i}>{inline(s.replace(/^#+ /, ""))}</h2>;
          if (s.startsWith("> "))
            return <blockquote key={i}>{inline(s.slice(2))}</blockquote>;
          const task = s.match(/^\s*[-*] \[([xX →])\]\s+(.*)$/);
          if (task) {
            const moved = task[1] === "→";
            return (
              <label className="noteCheck" key={i}>
                {moved ? (
                  <ArrowRight />
                ) : (
                  <input
                    type="checkbox"
                    disabled={note.trashed}
                    checked={task[1] !== " "}
                    onChange={(e) => {
                      const lines = note.body.split("\n");
                      lines[i] = s.replace(
                        /\[[ xX]\]/,
                        e.target.checked ? "[x]" : "[ ]",
                      );
                      save({ body: lines.join("\n") });
                    }}
                  />
                )}
                <span>
                  {inline(task[2])}
                  {moved && <small> · Sent to Tasks</small>}
                </span>
              </label>
            );
          }
          return <p key={i}>{s ? inline(s) : <br />}</p>;
        })
      ) : (
        <p>Select Write to add text.</p>
      )}
    </div>
  );
}
function TaskConversion({ note, data, today, update, close, go }) {
  const choices = taskLines(note);
  const [picked, pick] = useState(choices.map((t) => t.index)),
    [error, fail] = useState("");
  return (
    <Modal title="Send checklist to Tasks" close={close}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.target);
          try {
            const result = convertLines(
              note,
              picked,
              f.get("project").trim(),
              f.get("date"),
              freshTask,
            );
            const queuePatch = f.has("queue")
              ? {
                  studio: {
                    ...(data.studio || defaultStudio()),
                    queue: [
                      ...availableQueue(data).map((t) => t.id),
                      ...result.added.map((t) => t.id),
                    ],
                  },
                }
              : {};
            if (
              update({
                ...queuePatch,
                tasks: [...result.added, ...(data.tasks || [])],
                notes: putNote(data.notes, result.note),
              })
            ) {
              close();
              if (e.nativeEvent.submitter?.name === "visit") go("Tasks");
            }
          } catch (e) {
            fail(e.message);
          }
        }}
      >
        <small>
          Selected lines will be marked with an arrow. Each becomes an
          independent task with this note’s title in its details.
        </small>
        <div className="pair">
          <label>
            Task project
            <input
              name="project"
              list="noteProjects"
              maxLength={48}
              placeholder="Inbox"
            />
          </label>
          <datalist id="noteProjects">
            {projectInfo(data)
              .filter((p) => !p.archived)
              .map((p) => (
                <option key={p.name}>{p.name}</option>
              ))}
          </datalist>
          <label>
            Task deadline
            <input type="date" name="date" defaultValue={today} />
          </label>
        </div>
        <label className="noteCheck">
          <input type="checkbox" name="queue" />
          Also add to focus queue
        </label>
        <div className="noteChoices">
          {choices.map((t) => (
            <label className="noteCheck" key={t.index}>
              <input
                type="checkbox"
                checked={picked.includes(t.index)}
                onChange={(e) =>
                  pick(
                    e.target.checked
                      ? [...picked, t.index]
                      : picked.filter((i) => i !== t.index),
                  )
                }
              />
              {t.title}
            </label>
          ))}
        </div>
        {error && <small role="alert">{error}</small>}
        <footer className="wrap">
          <button disabled={!picked.length} name="visit" className="outline">
            Create and visit Tasks
          </button>
          <button disabled={!picked.length} className="primary">
            Create {picked.length} {picked.length === 1 ? "task" : "tasks"}
          </button>
        </footer>
      </form>
    </Modal>
  );
}
function LinkPicker({ notes, note, save, close }) {
  const [query, set] = useState("");
  const list = findNotes(notes, { q: query }).filter(
    (n) => n.id !== note.id && !note.links.includes(n.id),
  );
  return (
    <Modal title="Link another note" close={close}>
      <div className="noteChoices">
        <label className="searchBox">
          <Search />
          <input
            aria-label="Find note to link"
            value={query}
            onChange={(e) => set(e.target.value)}
            placeholder="Search active notes"
          />
        </label>
        {list.map((n) => (
          <button
            key={n.id}
            className="atlasRow"
            onClick={() => {
              if (save({ links: [...note.links, n.id] })) close();
            }}
          >
            <Link2 />
            <span>
              {n.title}
              <small>{n.folder}</small>
            </span>
          </button>
        ))}
        {!list.length && (
          <p>
            No other matching notes. Create another note or change your search.
          </p>
        )}
      </div>
    </Modal>
  );
}
function download(note) {
  const a = document.createElement("a");
  a.download =
    note.title.replace(/[\x00-\x1f\\/:*?"<>|]/g, "_").slice(0, 100) + ".md";
  a.href = URL.createObjectURL(
    new Blob([exportMarkdown(note)], { type: "text/markdown;charset=utf-8" }),
  );
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
}
export function NotesDesk(props) {
  const { data, update, go, target } = props,
    notes = data.notes || [];
  const [active, setActive] = useState(target?.id || ""),
    [q, query] = useState(""),
    [folder, group] = useState(""),
    [tag, filter] = useState(""),
    [scope, view] = useState("All"),
    [order, sort] = useState("Recent"),
    [modal, open] = useState(""),
    [read, preview] = useState(false),
    [wide, expand] = useState(false),
    [imported, load] = useState(null),
    [detail, show] = useState(!!target);
  const area = useRef(),
    picker = useRef();
  const live = notes.filter((n) => !n.trashed);
  const list = findNotes(notes, { q, scope, folder, tag, order });
  const note = list.find((n) => n.id === active) || list[0];
  function choose(n) {
    setActive(n?.id || "");
    show(!!n);
    preview(false);
    if (area.current) area.current.scrollTop = 0;
  }
  function jump(n) {
    group("");
    filter("");
    query("");
    view("All");
    choose(n);
  }
  function save(fields) {
    const changed = { ...note, ...fields, updated: Date.now() };
    if (!update({ notes: putNote(notes, changed) })) return false;
    setActive(changed.id);
    if (!findNotes([changed], { q, scope, folder, tag }).length) jump(changed);
    return true;
  }
  function close() {
    open("");
    load(null);
  }
  function move() {
    const other = list.find((n) => n !== note);
    if (
      update({
        notes: putNote(notes, {
          ...note,
          trashed: !note.trashed,
          updated: Date.now(),
        }),
      })
    ) {
      choose(other);
      expand(false);
      show(false);
    }
  }
  function insert(prefix, suffix = "") {
    const el = area.current,
      start = el.selectionStart,
      end = el.selectionEnd;
    const lineStart =
      !suffix && start && note.body[start - 1] !== "\n" ? "\n" : "";
    const head = note.body.slice(0, start) + lineStart + prefix;
    const body =
      head + note.body.slice(start, end) + suffix + note.body.slice(end);
    if (body.length > 100000)
      return alert("This note is at the character limit.");
    if (save({ body }))
      requestAnimationFrame(() => {
        el.focus();
        el.setSelectionRange(head.length, head.length + end - start);
      });
  }
  async function importFile(e) {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    try {
      if (file.size > 400000 || !/[.](txt|md|markdown)$/i.test(file.name))
        throw Error();
      const body = await file.text();
      if (body.length > 100000 || body.includes("\0")) throw Error();
      load({
        initialBody: body,
        initialTitle: file.name.replace(/\.[^.]+$/, "").slice(0, 160),
      });
      open("create");
    } catch {
      alert("Select a UTF-8 text or Markdown file up to 100,000 characters.");
    }
  }
  const outgoing = note ? live.filter((n) => note.links.includes(n.id)) : [];
  const incoming = note ? live.filter((n) => n.links.includes(note.id)) : [];
  const tasks = note ? taskLines(note) : [];
  const folders = [...new Set(live.map((n) => n.folder))].sort();
  const tags = [...new Set(live.flatMap((n) => tagList(n.tags)))].sort();
  return (
    <section
      className={
        "content deskPage" +
        (wide ? " deskWide" : "") +
        (detail && note ? " deskDetail" : "")
      }
    >
      <header className="line wrap">
        <div>
          <h1>Notes desk</h1>
          <small>
            {live.length} active · {folders.length}{" "}
            {folders.length === 1 ? "folder" : "folders"}
          </small>
        </div>
        <div className="spacer" />
        <button className="outline" onClick={() => picker.current.click()}>
          <Upload />
          Import text
        </button>
        <input
          ref={picker}
          hidden
          type="file"
          aria-label="Note file"
          accept=".txt,.md,.markdown"
          onChange={importFile}
        />
        <button className="primary" onClick={() => open("create")}>
          <Plus />
          New note
        </button>
      </header>
      <div className="deskShell">
        <div className="noteShelf">
          <label className="searchBox">
            <Search />
            <input
              placeholder="Search or #tag"
              aria-label="Search notes"
              value={q}
              onChange={(e) => query(e.target.value)}
            />
          </label>
          <div className="atlasTabs">
            {["All", "Pinned", "Trash"].map((s) => (
              <button
                key={s}
                aria-pressed={scope === s}
                onClick={() => {
                  view(s);
                  query("");
                  filter("");
                  group("");
                  choose(null);
                }}
              >
                {s}
              </button>
            ))}
          </div>
          {scope !== "Trash" && (
            <div className="deskFilter">
              <select
                aria-label="Filter folder"
                value={folder}
                onChange={(e) => group(e.target.value)}
              >
                <option value="">All folders</option>
                {folders.map((f) => (
                  <option key={f}>{f}</option>
                ))}
              </select>
              <select
                aria-label="Filter tag"
                value={tag}
                onChange={(e) => filter(e.target.value)}
              >
                <option value="">All tags</option>
                {tags.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </div>
          )}
          <div className="line">
            <small>
              {list.length} {list.length === 1 ? "note" : "notes"}
            </small>
            <div className="spacer" />
            <select
              aria-label="Sort notes"
              value={order}
              onChange={(e) => sort(e.target.value)}
            >
              {["Recent", "Title", "Created"].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </div>
          <div className="deskCards">
            {list.map((n) => (
              <button
                key={n.id}
                data-note={n.color}
                aria-current={note === n ? "true" : undefined}
                onClick={() => choose(n)}
              >
                <div className="line">
                  <i />
                  <b>{n.title}</b>
                  {n.pinned && <Pin />}
                </div>
                <span>{snippet(n)}</span>
                <small>
                  {n.folder} · {dateLabel(n.updated)}
                </small>
              </button>
            ))}
            {!list.length && (
              <small>
                {scope === "Trash"
                  ? "Trash is empty."
                  : live.length
                    ? "No matching notes."
                    : "Create your first note to start a collection."}
              </small>
            )}
          </div>
        </div>
        {note ? (
          <article className="notePaper" key={note.id} data-note={note.color}>
            <div className="line wrap noteHeadBar">
              <Icon
                icon={ArrowLeft}
                label="Back to notes"
                className="backToNotes"
                onClick={() => {
                  expand(false);
                  show(false);
                }}
              />
              <span className="deskFolder">
                <Folder />
                {note.folder}
              </span>
              <div className="spacer" />
              {note.trashed ? (
                <>
                  <button className="outline" onClick={move}>
                    <ArchiveRestore />
                    Restore note
                  </button>
                  <button
                    onClick={() => {
                      if (
                        confirm(
                          "Permanently delete this note and its links?",
                        ) &&
                        update({ notes: purgeNote(notes, note.id) })
                      ) {
                        choose(null);
                        expand(false);
                      }
                    }}
                  >
                    Delete forever
                  </button>
                </>
              ) : (
                <>
                  <Icon
                    icon={note.pinned ? PinOff : Pin}
                    label={note.pinned ? "Unpin note" : "Pin note"}
                    aria-pressed={note.pinned}
                    onClick={() => save({ pinned: !note.pinned })}
                  />
                  <Icon
                    icon={PenLine}
                    label="Edit note details"
                    onClick={() => open("edit")}
                  />
                  <Icon
                    icon={Link2}
                    label="Link note"
                    onClick={() => open("link")}
                  />
                  <Icon
                    icon={Copy}
                    label="Duplicate note"
                    onClick={() => {
                      const duplicate = newNote({
                        ...note,
                        id: crypto.randomUUID(),
                        title: (note.title + " (copy)").slice(0, 160),
                        created: Date.now(),
                        updated: Date.now(),
                        pinned: false,
                      });
                      if (update({ notes: putNote(notes, duplicate) }))
                        jump(duplicate);
                    }}
                  />
                  <Icon
                    icon={Download}
                    label="Export Markdown"
                    onClick={() => download(note)}
                  />
                  <Icon
                    icon={Trash2}
                    label="Move note to trash"
                    onClick={move}
                  />
                  <Icon
                    icon={wide ? Shrink : Expand}
                    label={wide ? "Show notes list" : "Expand note"}
                    onClick={() => expand(!wide)}
                  />
                </>
              )}
            </div>
            <h2>{titleOf(note)}</h2>
            <div className="line wrap noteMeta">
              <small>{dateLabel(note.updated)}</small>
              {tagList(note.tags).map((t) => (
                <button
                  key={t}
                  disabled={note.trashed}
                  onClick={() => {
                    jump(note);
                    filter(t);
                    show(false);
                    expand(false);
                  }}
                >
                  #{t}
                </button>
              ))}
            </div>
            {!note.trashed && (
              <div className="noteBar line wrap">
                {!read &&
                  [
                    [Bold, "Bold text", "**", "**"],
                    [Italic, "Italic text", "_", "_"],
                    [Heading2, "Heading", "## "],
                    [Quote, "Block quote", "> "],
                    [CheckSquare, "Checklist item", "- [ ] "],
                  ].map(([icon, label, a, b]) => (
                    <Icon
                      key={label}
                      icon={icon}
                      label={label}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => insert(a, b)}
                    />
                  ))}
                <div className="spacer" />
                {tasks.length > 0 && (
                  <button onClick={() => open("tasks")}>
                    <ArrowUpRight />
                    To tasks ({tasks.length})
                  </button>
                )}
                <button aria-pressed={read} onClick={() => preview(!read)}>
                  {read ? (
                    <>
                      <PenLine />
                      Write
                    </>
                  ) : (
                    <>
                      <Eye />
                      Preview
                    </>
                  )}
                </button>
              </div>
            )}
            {read || note.trashed ? (
              <Reading {...{ note, save }} />
            ) : (
              <textarea
                ref={area}
                className="noteBody"
                aria-label="Note body"
                onKeyDown={(e) => {
                  if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
                  const mark = { b: "**", i: "_" }[e.key.toLowerCase()];
                  if (mark) {
                    e.preventDefault();
                    insert(mark, mark);
                  }
                  if (e.key === "Enter") {
                    e.preventDefault();
                    preview(true);
                  }
                }}
                placeholder="Start typing… Use the checklist tool to turn ideas into tasks."
                maxLength={100000}
                value={note.body}
                onChange={(e) => save({ body: e.target.value })}
              />
            )}
            {!note.trashed && (outgoing.length > 0 || incoming.length > 0) && (
              <div className="noteLinks">
                {[
                  [outgoing, "Linked notes"],
                  [incoming, "Linked from"],
                ].map(
                  ([items, label]) =>
                    items.length > 0 && (
                      <div key={label} className="line wrap">
                        <small>{label}</small>
                        {items.map((n) => (
                          <span className="line" key={n.id}>
                            <button onClick={() => jump(n)}>
                              <FileText />
                              {n.title}
                            </button>
                            {items === outgoing && (
                              <Icon
                                icon={Unlink}
                                label={"Unlink " + n.title}
                                onClick={() =>
                                  save({
                                    links: note.links.filter((k) => k !== n.id),
                                  })
                                }
                              />
                            )}
                          </span>
                        ))}
                      </div>
                    ),
                )}
              </div>
            )}
            <footer className="line wrap">
              <small>
                <Check />
                Saved locally · Unencrypted
              </small>
              <small>{words(note.body)} words</small>
            </footer>
          </article>
        ) : (
          <article className="deskBlank">
            <NotebookPen />
            <h2>
              {scope === "Trash"
                ? "No deleted notes"
                : live.length
                  ? "No results"
                  : "A place for ideas"}
            </h2>
            <p>
              Keep project notes, study guides and checklists here. Notes appear
              in workspace search and unencrypted backups.
            </p>
            <button className="outline" onClick={() => go("Journal")}>
              <LockKeyhole />
              Open private journal
            </button>
          </article>
        )}
      </div>
      {["create", "edit"].includes(modal) && (
        <CaptureNote
          {...props}
          onEdit={jump}
          existing={modal === "edit" ? note : null}
          folder={folder}
          {...imported}
          close={close}
        />
      )}
      {modal === "link" && <LinkPicker {...{ note, notes, save, close }} />}
      {modal === "tasks" && (
        <TaskConversion {...props} note={note} close={close} />
      )}
    </section>
  );
}
