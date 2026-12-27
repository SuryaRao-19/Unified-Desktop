import React, { useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  LockKeyhole,
  Star,
  ArrowUpRight,
  ShieldCheck,
} from "lucide-react";
import { Modal, Icon } from "./ui";
import { date, key, month, days, fmt } from "./model";
import { journalMonth, moods, tagsOf } from "./diaryTools";
import "./reflection.css";
const colors = [
  "#868da4",
  "#218a70",
  "#5478d7",
  "#a77124",
  "#a45ca5",
  "#c25269",
];
const shade = (value) => colors[moods.indexOf(value)] || colors[0];
export function Reflection({ entries, day, choose, close, lock, saving }) {
  const [period, pick] = useState(day.slice(0, 7)),
    [mood, setMood] = useState(""),
    [tag, setTag] = useState(""),
    [star, only] = useState(false);
  const first = date(period + "-01"),
    last = new Date(first.getFullYear(), first.getMonth() + 1, 0);
  const calendar = days(first, last.getDate());
  const report = journalMonth(entries, period);
  const matches = report.dates.filter((d) => {
    const e = entries[d];
    return (
      (!star || e.favorite) &&
      (!mood || mood === (moods.includes(e.mood) ? e.mood : "No mood")) &&
      (!tag || tagsOf(e).some((t) => t.toLocaleLowerCase() === tag))
    );
  });
  function reset() {
    setMood("");
    setTag("");
    only(false);
  }
  function select(m) {
    pick(m);
    reset();
  }
  function visit(d) {
    choose(d);
    close();
  }
  return (
    <Modal title="Private insights" close={close}>
      <div className="reflections">
        <header className="wrap">
          <div className="line">
            <Icon
              label="Previous insight month"
              icon={ChevronLeft}
              onClick={() => select(key(month(first, -1)).slice(0, 7))}
            />
            <h3>{fmt(first, { month: "long", year: "numeric" })}</h3>
            <Icon
              label="Next insight month"
              icon={ChevronRight}
              onClick={() => select(key(month(first, 1)).slice(0, 7))}
            />
          </div>
          <button className="outline" onClick={lock} disabled={saving}>
            <LockKeyhole />
            Lock now
          </button>
        </header>
        <div className="journalTotals">
          {[
            [report.dates.length, "Entries"],
            [report.wordCount.toLocaleString(), "Words"],
            [report.writingDays, "Writing days"],
            [report.favorites, "Favorites"],
          ].map(([n, label]) => (
            <div key={label}>
              <strong>{n}</strong>
              <small>{label}</small>
            </div>
          ))}
        </div>
        <div className="reflectionGrid">
          <div>
            <h3>Mood calendar</h3>
            <div className="moodCalendar">
              {"MTWTFSS".split("").map((v, i) => (
                <small key={i}>{v}</small>
              ))}
              {Array.from({ length: (first.getDay() + 6) % 7 }, (_, i) => (
                <span key={i} />
              ))}
              {calendar.map((d) => {
                const stamp = key(d),
                  id =
                    matches.find((k) => k.startsWith(stamp)) ||
                    report.dates.find((k) => k.startsWith(stamp)),
                  e = entries[id];
                return (
                  <button
                    key={stamp}
                    title={e?.mood || "No entry"}
                    aria-label={"Open entry " + stamp}
                    className={matches.includes(id) ? "hasMood" : ""}
                    disabled={!e}
                    style={{ "--shade": shade(e?.mood) }}
                    onClick={() => visit(id)}
                  >
                    {d.getDate()}
                  </button>
                );
              })}
            </div>
          </div>
          <div>
            <h3>Recorded moods</h3>
            <div className="moodBars">
              {[...moods.slice(1), moods[0]].map((m) => (
                <button
                  key={m}
                  disabled={!report.counts[m]}
                  aria-pressed={mood === m}
                  style={{ "--shade": shade(m) }}
                  onClick={() => setMood(mood === m ? "" : m)}
                >
                  <span>{m}</span>
                  <i>
                    <i
                      style={{
                        width:
                          (report.counts[m] * 100) /
                            (report.dates.length || 1) +
                          "%",
                      }}
                    />
                  </i>
                  <b>{report.counts[m]}</b>
                </button>
              ))}
            </div>
          </div>
        </div>
        {report.tags.length > 0 && (
          <div className="reflectionTags">
            {report.tags.map(([t, n]) => (
              <button
                className={tag === t ? "active" : "outline"}
                aria-pressed={tag === t}
                key={t}
                onClick={() => setTag(tag === t ? "" : t)}
              >
                #{t} <small>{n}</small>
              </button>
            ))}
          </div>
        )}
        <header className="wrap">
          <b>
            {matches.length} {matches.length === 1 ? "entry" : "entries"} to
            revisit
          </b>
          <div className="spacer" />
          {(mood || tag || star) && (
            <button onClick={reset}>Reset filters</button>
          )}
          <Icon
            icon={Star}
            label="Only favorite entries"
            aria-pressed={star}
            onClick={() => only(!star)}
          />
        </header>
        <div className="reflectionResults">
          {matches.map((d) => (
            <button key={d} onClick={() => visit(d)}>
              <i style={{ background: shade(entries[d].mood) }} />
              <small>
                {fmt(date(d.slice(0, 10)), { day: "numeric", month: "short" })}
              </small>
              <span>
                {entries[d].title ||
                  entries[d].text.trim().split("\n")[0] ||
                  "Untitled entry"}
              </span>
              {entries[d].favorite && <Star />}
              <ArrowUpRight />
            </button>
          ))}
          {!matches.length && (
            <p>
              {report.dates.length
                ? "No entries match these filters."
                : "No entries this month. Add a note or select a mood to see it here."}
            </p>
          )}
        </div>
        <small className="line">
          <ShieldCheck />
          Computed on this device. This view closes when the journal locks.
        </small>
      </div>
    </Modal>
  );
}
