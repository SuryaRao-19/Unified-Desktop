export const blankEntry = () => ({
  title: "",
  text: "",
  mood: "No mood",
  tags: "",
  favorite: false,
});
export const hasEntry = (entry) =>
  Boolean(
    entry.emotion ||
    entry.media?.length ||
    entry.notebook ||
    entry.text ||
    entry.title ||
    entry.tags ||
    entry.favorite ||
    entry.mood !== "No mood",
  );
export const tagsOf = (entry) => [
  ...new Set(
    (entry.tags || "")
      .split(",")
      .map((t) => t.trim().replace(/^#/, ""))
      .filter(Boolean),
  ),
];
export const words = (text) =>
  text
    .trim()
    .split(/\s+/u)
    .filter((t) => /[\p{L}\p{N}]/u.test(t)).length;
export function matchesDiary(entries, query = "", favorites = false) {
  const tokens = query.trim().toLocaleLowerCase().split(/\s+/);
  return Object.keys(entries)
    .sort()
    .reverse()
    .filter((d) => {
      const item = entries[d];
      if (favorites && !item.favorite) return false;
      const haystack = [
        d.slice(0, 10),
        item.notebook,
        item.emotion,
        item.title,
        item.text,
        item.mood,
        item.tags,
      ]
        .join(" ")
        .toLocaleLowerCase();
      return tokens.every((t) =>
        t.startsWith("#")
          ? tagsOf(item).some((tag) => tag.toLocaleLowerCase() === t.slice(1))
          : haystack.includes(t),
      );
    });
}
export const prompts = [
  "What would you like to remember about today?",
  "Which small moment made you feel at home?",
  "What took more energy than you expected?",
  "What is one thing you can leave until tomorrow?",
  "Who made a difference to your day?",
  "What are you proud of, even if nobody saw it?",
  "Where did you find a little quiet today?",
];
export const templates = {
  "Dream journal":
    "## The dream\n\n\n## Details and symbols\n\n\n## How I felt waking up\n",
  "Gratitude letter":
    "## Someone I appreciate\n\n\n## What they did\n\n\n## What I want them to know\n",
  "Evening reflection":
    "## A moment to remember\n\n\n## What I learned\n\n\n## Tomorrow, I want to…\n",
  "Three good things": "## Today I’m grateful for\n\n- \n- \n- ",
  "Weekly reset":
    "## Wins this week\n\n\n## What felt difficult\n\n\n## One change for next week\n",
};

// Derived in memory by the unlocked notebook. Nothing from this report is persisted.
export const moods = ["No mood", "Great", "Good", "Okay", "Low", "Difficult"];
export function journalMonth(entries, period) {
  const dates = Object.keys(entries)
    .filter((day) => day.startsWith(period + "-"))
    .sort()
    .reverse();
  const counts = Object.fromEntries(moods.map((m) => [m, 0]));
  const tags = new Map();
  let wordCount = 0,
    favorites = 0,
    writingDays = new Set();
  for (const d of dates) {
    const e = entries[d];
    const n = words(e.text);
    wordCount += n;
    if (n) writingDays.add(d.slice(0, 10));
    if (e.favorite) favorites++;
    counts[moods.includes(e.mood) ? e.mood : "No mood"]++;
    for (const tag of new Set(tagsOf(e).map((v) => v.toLocaleLowerCase())))
      tags.set(tag, (tags.get(tag) || 0) + 1);
  }
  return {
    dates,
    counts,
    tags: [...tags].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])),
    wordCount,
    writingDays: writingDays.size,
    favorites,
  };
}

export const dayOf = (id) => id.slice(0, 10);
export const notebookOf = (e) => e?.notebook || "Personal";
export function onDate(entries, stamp) {
  return Object.keys(entries)
    .filter((id) => dayOf(id) === stamp)
    .sort((a, b) =>
      (entries[b].time || "").localeCompare(entries[a].time || ""),
    );
}
export function yearReport(entries, year) {
  const list = Object.entries(entries).filter(([id]) =>
    id.startsWith(year + "-"),
  );
  const months = Array.from(
    { length: 12 },
    (_, i) => list.filter(([d]) => +d.slice(5, 7) === i + 1).length,
  );
  return {
    count: list.length,
    days: new Set(list.map(([id]) => dayOf(id))).size,
    months,
    words: list.reduce((n, [, e]) => n + words(e.text), 0),
    stars: list.filter(([, e]) => e.favorite).length,
  };
}
