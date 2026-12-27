import React from "react";
import { key, clock, fmt, types } from "./model";
import { dailyPlan, suggest, durationText } from "./planning";
import { Coffee, Clock3, MapPin, TriangleAlert, Plus } from "lucide-react";

export function DayPlan({ visible, events, day, edit, now, create }) {
  const { timed, labels, minutes, doubleBooked } = dailyPlan(visible, day);
  const gap = suggest(events, day, 30, now, true).find(
    (g) => key(g.day) === key(day),
  );
  const current =
    key(now) === key(day) ? now.getHours() * 60 + now.getMinutes() : -1;
  return (
    <section className="dayPlan">
      <span className="eyebrow">
        {fmt(day, { weekday: "long", month: "short", day: "numeric" })}
      </span>
      <h2>Day plan</h2>
      <div className="summaryTile">
        <Clock3 />
        <b>{durationText(minutes)}</b>
        <small>
          scheduled · {timed.length + labels.length}{" "}
          {timed.length + labels.length === 1 ? "event" : "events"}
        </small>
      </div>
      {doubleBooked && (
        <small className="conflict">
          <TriangleAlert />
          Some events overlap
        </small>
      )}
      {gap && (
        <button
          className="suggestion"
          onClick={() => create(day, gap.start, gap.start + 30)}
        >
          <Coffee />
          <span>
            <b>Open at {clock(gap.start)}</b>
            <small>Add a 30 min block</small>
          </span>
          <Plus />
        </button>
      )}
      <h3>Itinerary</h3>
      {[...labels, ...timed].map((e) => (
        <button
          key={e.id + e.on}
          className={"itinerary t" + types.indexOf(e.type)}
          onClick={() => edit(e.original || e)}
        >
          <i />
          <div>
            <small>
              {e.allDay
                ? "All day"
                : e.continued
                  ? "Continues until " + clock(e.end)
                  : clock(e.start) +
                    " · " +
                    durationText(
                      (e.original || e).end - (e.original || e).start,
                    )}
              {!e.allDay && current >= e.start && current < e.end && " · Now"}
            </small>
            <b>{e.title}</b>
            {e.location && (
              <small>
                <MapPin />
                {e.location}
              </small>
            )}
          </div>
        </button>
      ))}
      {!labels.length && !timed.length && (
        <p>No events visible for this day.</p>
      )}
    </section>
  );
}
