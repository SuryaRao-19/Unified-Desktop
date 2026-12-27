import { add, clock, date, days, key, schedule, time } from "./model.js";

// Stored intervals belong to their start day. Overnight events have an end > 1440.
// A clipped portion always points back to the exact occurrence it represents.
export function portions(events, day) {
  const today = schedule(events, day).filter((e) => !e.allDay);
  const yesterday = schedule(events, add(day, -1)).filter((e) => e.end > 1440);
  return [
    ...yesterday.map((e) => ({
      ...e,
      start: 0,
      end: e.end - 1440,
      original: e,
      continued: true,
    })),
    ...today.map((e) => (e.end > 1440 ? { ...e, end: 1440, original: e } : e)),
  ].sort((a, b) => a.start - b.start || b.end - a.end);
}

export function periodText(event) {
  if (event.allDay) return "All day";
  return (
    clock(event.start) +
    " – " +
    clock(event.end % 1440) +
    (event.end > 1440 ? " (+1 day)" : "")
  );
}

export function overlap(events, event) {
  if (event.allDay || !event.date || event.end <= event.start) return [];
  const day = date(event.date);
  const hits = [];
  for (const offset of [-1, 0, 1]) {
    for (const e of schedule(events, add(day, offset))) {
      if (
        e.id !== event.id &&
        !e.allDay &&
        e.start + 1440 * offset < event.end &&
        e.end + 1440 * offset > event.start
      )
        hits.push(e);
    }
  }
  return hits;
}

export function available(events, day, length, start = 540, end = 1080) {
  // All-day entries are informational. Hidden timed calendars still reserve time.
  const gaps = [];
  let cursor = start;
  for (const e of portions(events, day)) {
    if (e.start >= end) break;
    if (e.start - cursor >= length) gaps.push({ start: cursor, end: e.start });
    cursor = Math.max(cursor, e.end);
  }
  if (end - cursor >= length) gaps.push({ start: cursor, end });
  return gaps;
}

export function suggest(events, from, length, now, weekends) {
  const options = [];
  for (const day of days(from, 7)) {
    if (key(day) < key(now) || (!weekends && [0, 6].includes(day.getDay())))
      continue;
    const min =
      key(day) === key(now)
        ? Math.max(
            540,
            15 * Math.ceil((now.getHours() * 60 + now.getMinutes() + 1) / 15),
          )
        : 540;
    for (const gap of available(events, day, length, min))
      options.push({ ...gap, day });
  }
  return options;
}

const weekdayNames = [
  "sunday",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
];
// Parse the time separately so ranges and single times share validation.
function readTime(raw) {
  if (/^noon$/i.test(raw)) return 720;
  if (/^midnight$/i.test(raw)) return 0;
  const hit = /^(\d{1,2})(?::(\d\d))?\s*(am|pm)?$/i.exec(raw);
  if (!hit) return null;
  const [, h, m, half] = hit;
  if ((half ? +h < 1 || +h > 12 : +h > 23 || !m) || +m > 59) return null;
  return (
    (half ? (+h % 12) + (half.toLowerCase() === "pm" ? 12 : 0) : +h) * 60 +
    Number(m || 0)
  );
}
function relativeDay(phrase, base, now) {
  if (!phrase) return base;
  const word = phrase.toLowerCase();
  if (word === "today") return now;
  if (word === "tomorrow") return add(now, 1);
  if (word === "day after tomorrow") return add(now, 2);
  if (/^in /.test(word))
    return add(
      now,
      Number(word.split(" ")[1]) * (word.includes("week") ? 7 : 1),
    );
  if (/^\d/.test(word)) return key(date(word)) === word ? date(word) : null;
  const weekday = weekdayNames.indexOf(word.replace(/^next /, ""));
  const offset = (weekday - now.getDay() + 7) % 7;
  return add(now, offset || (word.startsWith("next ") ? 7 : 0));
}
export function parseQuick(input, base, now) {
  let text = input.trim().replace(/\s+/g, " ");
  const fields = {};
  const location = /\s+@\s*(.+)$/.exec(text);
  if (location) {
    fields.location = location[1];
    text = text.slice(0, location.index);
  }
  const tag = /\s+#(work|personal|class|exam|deadline|event)$/i.exec(text);
  if (tag) {
    fields.type = tag[1][0].toUpperCase() + tag[1].slice(1).toLowerCase();
    text = text.slice(0, tag.index);
  }
  const reminder = /\s+remind (\d+)\s*(?:minutes?|mins?|m)(?: before)?$/i.exec(
    text,
  );
  if (reminder) {
    fields.alert = +reminder[1];
    if (![0, 5, 15, 30, 60, 1440].includes(fields.alert)) return null;
    text = text.slice(0, reminder.index);
  }
  const repeat =
    /\s+(?:every (day|weekday|week|month|year)|daily|weekly|monthly|yearly|weekdays)$/i.exec(
      text,
    );
  if (repeat) {
    fields.repeat = {
      day: "Daily",
      weekday: "Weekdays",
      week: "Weekly",
      month: "Monthly",
      year: "Yearly",
      daily: "Daily",
      weekly: "Weekly",
      monthly: "Monthly",
      yearly: "Yearly",
      weekdays: "Weekdays",
    }[(repeat[1] || repeat[0].trim()).toLowerCase()];
    text = text.slice(0, repeat.index);
  }
  // Allow a trailing date after a single explicit time.
  text = text.replace(
    / ((?:at )?(?:noon|midnight|\d{1,2}:\d{2}(?:\s?[ap]m)?|\d{1,2}\s?[ap]m)) (today|tomorrow|(?:next )?(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)|\d{4}-\d{2}-\d{2})$/i,
    " $2 $1",
  );
  const every =
    /\bevery (other )?(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/i.exec(
      text,
    );
  if (every) {
    if (fields.repeat) return null;
    fields.repeat = "Weekly";
    if (every[1]) fields.interval = 2;
    text = text.replace(every[0], every[2]);
  }
  const duration = /\s+for (\d+)\s*(minutes?|mins?|m|hours?|hrs?|h)$/i.exec(
    text,
  );
  let length = 60;
  if (duration) {
    length = +duration[1] * (/^h/i.test(duration[2]) ? 60 : 1);
    if (length < 1 || length > 1440) return null;
    text = text.slice(0, duration.index);
  }
  const relative = /^(.+?) in (\d+)\s*(minutes?|mins?|hours?|hrs?)$/i.exec(
    text,
  );
  if (relative) {
    const when = new Date(
      +now + Number(relative[2]) * (/^h/i.test(relative[3]) ? 60 : 1) * 60000,
    );
    if (!Number.isFinite(+when) || when.getFullYear() > 9999) return null;
    const start = when.getHours() * 60 + when.getMinutes();
    return {
      title: relative[1],
      date: key(when),
      start,
      end: start + length,
      allDay: false,
      ...fields,
    };
  }
  const parts =
    /^(.+?)\s+(?:(?:on )?(today|day after tomorrow|tomorrow|in \d{1,3} (?:days?|weeks?)|(?:next )?(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)|\d{4}-\d{2}-\d{2}) )?(?:(?:at|from) )?(all day|noon|midnight|\d{1,2}(?::\d\d)?(?:\s?[ap]m)?)(?:\s*(?:to|–|-)\s*(noon|midnight|\d{1,2}(?::\d\d)?(?:\s?[ap]m)?))?$/i.exec(
      text,
    );
  if (!parts) return null;
  const [, title, phrase, time, until] = parts;
  const day = relativeDay(phrase, base, now);
  if (!day || day.getFullYear() > 9999) return null;
  if (time.toLowerCase() === "all day")
    return duration || until
      ? null
      : { title, date: key(day), start: 0, end: 1440, allDay: true, ...fields };
  const start = readTime(time);
  if (start === null) return null;
  if (until) {
    const finish = readTime(until);
    if (finish === null || duration || finish === start) return null;
    length = (finish - start + 1440) % 1440;
  }
  return {
    title,
    date: key(day),
    start,
    end: start + length,
    allDay: false,
    ...fields,
  };
}
function calEscape(value) {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\r\n?|\n/g, "\\n")
    .replace(/([,;])/g, "\\$1");
}
const stamp = (day, m) =>
  key(add(day, Math.floor(m / 1440))).replaceAll("-", "") +
  "T" +
  time(m % 1440).replace(":", "") +
  "00";
function fold(line) {
  let result = "",
    count = 0;
  for (const char of line) {
    const size = new TextEncoder().encode(char).length;
    if (count + size > 75) {
      result += "\r\n ";
      count = 1;
    }
    result += char;
    count += size;
  }
  return result;
}
// Snapshot visible occurrences, with floating local times and exclusive all-day ends.
export function calendarFile(events, dates, now = new Date()) {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Unified Desktop//Planner 2//EN",
    "CALSCALE:GREGORIAN",
  ];
  const created = now.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
  for (const day of dates)
    for (const e of schedule(events, day)) {
      lines.push(
        "BEGIN:VEVENT",
        "UID:" + calEscape(e.id) + "-" + e.on + "@unified.local",
        "DTSTAMP:" + created,
      );
      if (e.allDay)
        lines.push(
          "DTSTART;VALUE=DATE:" + e.on.replaceAll("-", ""),
          "DTEND;VALUE=DATE:" + key(add(day, 1)).replaceAll("-", ""),
        );
      else
        lines.push(
          "DTSTART:" + stamp(day, e.start),
          "DTEND:" + stamp(day, e.end),
        );
      lines.push("SUMMARY:" + calEscape(e.title), "CATEGORIES:" + e.type);
      if (e.notes) lines.push("DESCRIPTION:" + calEscape(e.notes));
      if (e.location) lines.push("LOCATION:" + calEscape(e.location));
      lines.push("END:VEVENT");
    }
  return [...lines, "END:VCALENDAR", ""].map(fold).join("\r\n");
}

export function dailyPlan(events, day) {
  const timed = portions(events, day);
  const labels = schedule(events, day).filter((e) => e.allDay);
  const gaps = available(events, day, 1, 0, 1440);
  const minutes =
    1440 - gaps.reduce((sum, gap) => sum + gap.end - gap.start, 0);
  const doubleBooked =
    timed.reduce((sum, e) => sum + e.end - e.start, 0) > minutes;
  return { timed, labels, minutes, doubleBooked };
}

export const durationText = (m) =>
  [m >= 60 ? Math.floor(m / 60) + "h" : "", m % 60 || !m ? (m % 60) + "m" : ""]
    .filter(Boolean)
    .join(" ");
