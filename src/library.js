export const formats = ["Movie", "Series", "Anime"];
export const statuses = ["Watching", "Completed", "Rewatching", "On Hold"];
export const priorities = ["High", "Medium", "Low"];
export const blankTitle = (collection) => ({
  name: "",
  collection,
  format: "Movie",
  status: "Completed",
  priority: "Medium",
  rating: 0,
  genre: "",
  notes: "",
  favorite: false,
  episodes: 1,
  seen: 0,
});
export function samples() {
  return [
    ["Paper Skies", "Movie", "Drama", 1, 1, 9],
    ["The Last Platform", "Series", "Mystery", 10, 4, 8],
    ["Orchard Days", "Anime", "Adventure", 12, 7, 7],
    ["Lost in Kyoto", "Movie", "Travel", 1, 0, 0],
    ["Daybreak", "Series", "Thriller", 8, 0, 0],
    ["Wind Chasers", "Anime", "Fantasy", 24, 0, 0],
  ].map(([name, format, genre, episodes, seen, rating], i) => ({
    ...blankTitle(i < 3 ? "Watched" : "Watchlist"),
    id: "demo-" + i,
    name,
    year: [2022, 2025, 2023, 2024, 2026, 2025][i],
    runtime: [105, 46, 24, 112, 50, 22][i],
    seasons: [[1], [5, 5], [12], [1], [8], [12, 12]][i],
    shelf: [
      "Sunday nights",
      "After dark",
      "Comfort picks",
      "Sunday nights",
      "After dark",
      "Comfort picks",
    ][i],
    synopsis: [
      "Two letters cross paths in the sky above a seaside town.",
      "A missing train. A city in the rain. A night dispatcher follows a signal from an abandoned station.",
      "A summer in the hills brings a family orchard back to life.",
      "A photographer spends one unexpected weekend following a stranger’s map.",
      "At first light, an isolated watchtower receives a call from tomorrow.",
      "Young pilots race to restore the winds to a floating archipelago.",
    ][i],
    sample: true,
    format,
    genre,
    episodes,
    seen,
    rating,
    favorite: i === 0 || i === 4,
    priority: priorities[i % 3],
    status: i === 0 ? "Completed" : "Watching",
  }));
}
export function metrics(titles) {
  const watched = titles.filter((t) => t.collection === "Watched"),
    queue = titles.filter((t) => t.collection === "Watchlist");
  const rated = watched.filter((t) => t.rating);
  const series = watched.filter((t) => t.format !== "Movie");
  const sum = (k) => series.reduce((s, t) => s + t[k], 0);
  const count = (items, field, values) =>
    Object.fromEntries(
      values.map((v) => [v, items.filter((t) => t[field] === v).length]),
    );
  return {
    watched,
    queue,
    average: rated.length
      ? (rated.reduce((s, t) => s + t.rating, 0) / rated.length).toFixed(1)
      : "—",
    seen: sum("seen"),
    total: sum("episodes"),
    favorites: titles.filter((t) => t.favorite).length,
    byFormat: count(titles, "format", formats),
    byStatus: count(watched, "status", statuses),
    byPriority: count(queue, "priority", priorities),
  };
}

export function position(t) {
  if (t.format === "Movie") return t.seen ? "Watched" : "Movie";
  let n = t.seen;
  for (const [i, length] of (t.seasons || [t.episodes]).entries()) {
    if (n < length) return "S" + (i + 1) + " · E" + (n + 1);
    n -= length;
  }
  return "Completed";
}
export function advance(t) {
  return progress(t, Math.min(t.episodes, t.seen + 1));
}
export const saveTitle = (data, t) => ({
  titles: [t, ...data.titles.filter((x) => x.id !== t.id)],
});
export function seasonCounts(value) {
  const parts = value.split(",").map((v) => v.trim());
  if (
    parts.length > 200 ||
    parts.some((s) => !/^\d+$/.test(s) || Number(s) < 1 || Number(s) > 100000)
  )
    return null;
  return parts.map(Number);
}
export function progress(t, seen) {
  const status =
    seen === t.episodes
      ? "Completed"
      : t.status === "Rewatching"
        ? "Rewatching"
        : "Watching";
  return { ...t, collection: "Watched", seen, status };
}
export function viewingStats(watched) {
  const genres = new Map();
  let time = 0,
    known = 0;
  for (const t of watched) {
    if (t.runtime && t.seen) {
      time += t.runtime * t.seen;
      known++;
    }
    for (const item of new Set(
      t.genre
        .split(",")
        .map((v) => v.trim())
        .filter(Boolean),
    ))
      genres.set(item, (genres.get(item) || 0) + 1);
  }
  return { time, known, genres: [...genres].sort((a, b) => b[1] - a[1]) };
}
export function filterLibrary(
  titles,
  {
    query = "",
    format = "",
    level = "",
    shelf = "",
    favorites = false,
    sort,
    watched = false,
  },
) {
  const search = query.toLowerCase().trim();
  const list = titles.filter(
    (t) =>
      (!favorites || t.favorite) &&
      (!format || format === t.format) &&
      (!shelf || shelf === t.shelf) &&
      (!level || level === t[watched ? "status" : "priority"]) &&
      [t.name, t.genre, t.creator, t.year, t.notes, t.shelf, t.synopsis]
        .join(" ")
        .toLowerCase()
        .includes(search),
  );
  const compare = {
    "Title A–Z": (a, b) => a.name.localeCompare(b.name),
    "Top rated": (a, b) => b.rating - a.rating,
    Year: (a, b) => (b.year || 0) - (a.year || 0),
    Priority: (a, b) =>
      priorities.indexOf(a.priority) - priorities.indexOf(b.priority),
    Shortest: (a, b) => (a.runtime || Infinity) - (b.runtime || Infinity),
    Progress: (a, b) => b.seen / b.episodes - a.seen / a.episodes,
  }[sort];
  return compare ? list.sort(compare) : list;
}
export function mediaFields(t) {
  return (
    ["shelf", "creator", "synopsis"].every(
      (k) => t[k] === undefined || typeof t[k] === "string",
    ) &&
    (!("year" in t) ||
      (Number.isInteger(t.year) && t.year >= 0 && t.year <= 9999)) &&
    (!("runtime" in t) ||
      (Number.isInteger(t.runtime) && t.runtime >= 0 && t.runtime <= 1440)) &&
    (t.seasons === undefined ||
      (Array.isArray(t.seasons) &&
        t.seasons.length <= 200 &&
        t.seasons.every((n) => Number.isSafeInteger(n) && n > 0) &&
        t.seasons.reduce((a, b) => a + b, 0) === t.episodes)) &&
    (t.poster === undefined ||
      (typeof t.poster === "string" &&
        t.poster.length < 500000 &&
        (!t.poster ||
          /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(t.poster))))
  );
}

// Only explicit progress increases count. Corrections in the title editor have no reliable viewing date.
export function recordViewing(data, t, day) {
  const old = data.titles.find((v) => v.id === t.id);
  const patch = saveTitle(data, { ...t, sample: false });
  if (!old || old.seen >= t.seen || t.collection !== "Watched") return patch;
  const count = t.seen - old.seen;
  const first = position({ ...t, seen: old.seen });
  const last = position({ ...t, seen: t.seen - 1 });
  const entry = {
    id: crypto.randomUUID(),
    titleId: t.id,
    name: t.name,
    format: t.format,
    day,
    count,
    minutes: count * (t.runtime || 0),
    label: count === 1 ? first : first + " – " + last,
    rewatch: old.status === "Rewatching",
  };
  return { ...patch, viewings: [entry, ...(data.viewings || [])] };
}
export function validViewing(v, isDate) {
  return (
    [v.titleId, v.name, v.label].every(
      (x) => typeof x === "string" && x.length > 0,
    ) &&
    isDate(v.day) &&
    formats.includes(v.format) &&
    typeof v.rewatch === "boolean" &&
    Number.isSafeInteger(v.count) &&
    v.count > 0 &&
    Number.isSafeInteger(v.minutes) &&
    v.minutes >= 0
  );
}
