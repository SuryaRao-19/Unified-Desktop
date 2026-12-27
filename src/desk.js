// Ordinary workspace notes never access the private journal.
export const noteColors = ["Iris", "Lagoon", "Amber", "Peony", "Sky", "Slate"];
export const templates = {
  Blank: "",
  Meeting: "## Agenda\n\n## Decisions\n\n## Follow-up\n- [ ] ",
  Study: "## Key idea\n\n## In my own words\n\n## Questions\n- [ ] ",
  Plan: "## Outcome\n\n## Steps\n- [ ] \n- [ ] \n\n## References\n",
  Reading: "## Source\n\n## Highlights\n\n## Takeaways\n",
};
const text = (v, n) => typeof v === "string" && v.length <= n;
const ids = (v) =>
  Array.isArray(v) &&
  v.every((s) => text(s, 128) && s.trim()) &&
  new Set(v).size === v.length;
export const tagList = (input) => [
  ...new Set(
    input
      .split(",")
      .map((t) => t.trim().replace(/^#/, "").trim().toLowerCase())
      .filter(Boolean),
  ),
];
export function validNotes(notes) {
  if (notes === undefined) return true;
  if (!Array.isArray(notes) || !notes.every((n) => n && typeof n === "object"))
    return false;
  const keys = notes.map((n) => n.id);
  if (!ids(keys)) return false;
  const present = new Set(keys);
  return notes.every(
    (n) =>
      text(n.title, 160) &&
      n.title.trim() &&
      text(n.body, 100000) &&
      text(n.folder, 60) &&
      n.folder.trim() &&
      text(n.tags, 300) &&
      noteColors.includes(n.color) &&
      typeof n.pinned === "boolean" &&
      typeof n.trashed === "boolean" &&
      ids(n.links) &&
      n.links.every((k) => k !== n.id && present.has(k)) &&
      [n.created, n.updated].every(
        (t) => Number.isSafeInteger(t) && t >= 0 && t <= 8640000000000000,
      ),
  );
}
export function newNote(fields = {}, now = Date.now()) {
  return {
    id: crypto.randomUUID(),
    title: "Untitled note",
    folder: "Inbox",
    body: "",
    color: "Iris",
    pinned: false,
    trashed: false,
    tags: "",
    links: [],
    created: now,
    updated: now,
    ...fields,
  };
}
export function putNote(notes, note) {
  return [note, ...notes.filter((n) => n.id !== note.id)];
}
export function purgeNote(notes, id) {
  if (!notes.some((n) => n.id === id && n.trashed)) return notes;
  return notes
    .filter((n) => n.id !== id)
    .map((n) =>
      n.links.includes(id)
        ? { ...n, links: n.links.filter((k) => k !== id) }
        : n,
    );
}
export function findNotes(
  notes,
  { scope = "All", folder = "", tag = "", q = "", order = "Recent" } = {},
) {
  const terms = q.toLowerCase().trim().split(/\s+/);
  return notes
    .filter((n) => {
      if (
        n.trashed !== (scope === "Trash") ||
        (scope === "Pinned" && !n.pinned) ||
        (folder && folder !== n.folder)
      )
        return false;
      const tags = tagList(n.tags);
      if (tag && !tags.includes(tag)) return false;
      const search = [n.title, n.body, n.folder, tags.join(" ")]
        .join(" ")
        .toLowerCase();
      return terms.every((term) =>
        term.startsWith("#")
          ? tags.includes(term.slice(1))
          : search.includes(term),
      );
    })
    .sort(
      (a, b) =>
        Number(b.pinned) - Number(a.pinned) ||
        (order === "Title"
          ? a.title.localeCompare(b.title)
          : order === "Created"
            ? b.created - a.created
            : b.updated - a.updated),
    );
}
export function exportMarkdown(note) {
  const tags = tagList(note.tags)
    .map((t) => "#" + t.replaceAll(" ", "-"))
    .join(" ");
  return (
    "# " + note.title + "\n\n" + (tags ? tags + "\n\n" : "") + note.body + "\n"
  );
}
export function taskLines(note) {
  return note.body
    .split("\n")
    .map((line, index) => ({
      index,
      title: line.match(/^\s*[-*] \[ \]\s+(.+?)\s*$/)?.[1],
    }))
    .filter((t) => t.title);
}
export function convertLines(note, indices, project, due, makeTask) {
  const tasks = taskLines(note).filter((t) => indices.includes(t.index));
  if (!tasks.length || tasks.some((t) => t.title.length > 180))
    throw Error("Select checklist lines with 1 to 180 characters each.");
  const body = note.body.split("\n");
  const added = tasks.map((t) => {
    body[t.index] = body[t.index].replace("[ ]", "[→]");
    return {
      ...makeTask(due, project),
      title: t.title,
      notes: "From note · " + note.title,
    };
  });
  return {
    note: { ...note, body: body.join("\n"), updated: Date.now() },
    added,
  };
}
