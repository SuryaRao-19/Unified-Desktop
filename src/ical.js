import { add, date, key, types } from "./model.js";
const unescapeText = (s) =>
  s.replace(/\\([nN,;\\])/g, (_, c) => (/[nN]/.test(c) ? "\n" : c));
function parseStamp(value) {
  const m = /^(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d)(?:00)?(Z)?)?$/.exec(value);
  if (!m) throw Error();
  const day = m[1] + "-" + m[2] + "-" + m[3];
  if (key(date(day)) !== day || +m[4] > 23 || +m[5] > 59) throw Error();
  if (!m[4]) return { day, allDay: true, start: 0 };
  const d = new Date(day + "T" + m[4] + ":" + m[5] + ":00" + (m[6] || ""));
  if (!m[6] && (d.getHours() !== +m[4] || d.getMinutes() !== +m[5]))
    throw Error();
  return {
    day: key(d),
    start: d.getHours() * 60 + d.getMinutes(),
    allDay: false,
  };
}
function readBlock(block) {
  const fields = new Map();
  for (const line of block
    .replace(/BEGIN:VALARM\n[\s\S]*?END:VALARM\n/gi, "")
    .split("\n")) {
    const i = line.indexOf(":");
    if (i < 1) continue;
    const prop = line.slice(0, i).toUpperCase(),
      k = prop.split(";")[0];
    if (
      [
        "RRULE",
        "RDATE",
        "EXDATE",
        "RECURRENCE-ID",
        "DURATION",
        "BEGIN",
      ].includes(k) ||
      prop.includes(";TZID=")
    )
      throw Error();
    fields.set(k, line.slice(i + 1));
  }
  const value = (k) => unescapeText(fields.get(k) || "");
  const title = value("SUMMARY").trim();
  if (!title || value("STATUS").toUpperCase() === "CANCELLED") throw Error();
  const { day, start, allDay } = parseStamp(value("DTSTART"));
  const next = key(add(date(day), 1));
  let end = 1440;
  if (fields.has("DTEND")) {
    const finish = parseStamp(value("DTEND"));
    if (allDay !== finish.allDay || ![day, next].includes(finish.day))
      throw Error();
    end = finish.start + (finish.day === next ? 1440 : 0);
    if (end <= start || end > start + 1440) throw Error();
  } else if (!allDay) throw Error();
  return {
    id: crypto.randomUUID(),
    sourceUid: value("UID"),
    date: day,
    start,
    end,
    allDay,
    title,
    notes: value("DESCRIPTION"),
    location: value("LOCATION"),
    type: types.includes(value("CATEGORIES")) ? value("CATEGORIES") : "Event",
    alert: -1,
    repeat: "Never",
  };
}
const signature = (e) =>
  JSON.stringify([
    e.title,
    e.date,
    e.start,
    e.end,
    !!e.allDay,
    e.notes,
    e.location || "",
  ]);
export function previewCalendar(text, events) {
  const raw = text.replace(/\r\n?/g, "\n").replace(/\n[ \t]/g, "");
  if (!/^BEGIN:VCALENDAR$/im.test(raw) || !/^END:VCALENDAR$/im.test(raw))
    throw Error("Select an iCalendar file.");
  const known = new Map(
    events.filter((e) => e.sourceUid).map((e) => [e.sourceUid, e]),
  );
  const signatures = new Set(events.map(signature)),
    uids = new Set();
  const changes = [];
  let skipped = 0,
    duplicates = 0;
  for (const match of raw.matchAll(
    /^BEGIN:VEVENT\n([\s\S]*?)^END:VEVENT$/gim,
  )) {
    let event;
    try {
      event = readBlock(match[1]);
    } catch {
      skipped++;
      continue;
    }
    const uid = event.sourceUid,
      old = uid && known.get(uid),
      sig = signature(event);
    if ((uid && uids.has(uid)) || signatures.has(sig)) {
      duplicates++;
      continue;
    }
    if (uid) uids.add(uid);
    signatures.add(sig);
    if (old) {
      if (old.repeat !== "Never" || old.taskId) {
        skipped++;
        continue;
      }
      event = { ...event, id: old.id, alert: old.alert, type: old.type };
    }
    changes.push({ event, old: old || null });
  }
  return { changes, duplicates, skipped };
}
export function applyCalendar(events, changes) {
  const replacements = new Map(
    changes.filter((c) => c.old).map((c) => [c.old.id, c.event]),
  );
  return [
    ...events.map((e) => replacements.get(e.id) || e),
    ...changes.filter((c) => !c.old).map((c) => c.event),
  ];
}
